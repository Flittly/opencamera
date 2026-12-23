import { setTimeout as wait } from 'node:timers/promises'

const endpoint='https://mcp.zhuanzhuan.com/zai/zai-transfer'
const version='2025-11-25'

// Errors are local codes only. A remote message or a response body could contain credentials.
function failure(status) {
  if(status===401||status===403)return Error('authorization')
  if(status===429)return Error('rate-limit')
  return Error('unavailable')
}
async function rpcReply(res,id) {
  if(!res.headers.get('content-type')?.includes('text/event-stream'))return res.json()
  // Do not wait for the event stream to close after receiving the matching response.
  let buf=''
  for await(const chunk of res.body.pipeThrough(new TextDecoderStream())){
    buf+=chunk
    if(buf.length>2_000_000)throw failure()
    const blocks=buf.split(/\r?\n\r?\n/)
    buf=blocks.pop()
    for(const block of blocks){
      const data=block.split(/\r?\n/).filter(s=>s.startsWith('data:')).map(s=>s.slice(5)).join('\n')
      if(!data)continue
      const msg=JSON.parse(data)
      if(msg.id===id)return msg
    }
  }
  throw failure()
}

function unwrap(result) {
  if(result?.isError)throw failure()
  let payload=result?.structuredContent
  if(!payload){
    const text=result?.content?.find(c=>c.type==='text')?.text
    if(!text)throw failure()
    payload=JSON.parse(text)
  }
  if(payload?.code!=null && Number(payload.code)!==0){
    // A missing model must not disable the provider for other bodies.
    if(Number(payload.code)===404)return null
    throw failure(Number(payload.code))
  }
  return payload && Object.hasOwn(payload,'data')?payload.data:payload
}

// A read-only MCP session. No remote tool definitions are executed or passed to a model.
export async function openZhuanzhuan(token,{request=fetch,pause=wait}={}) {
  const headers={
    Accept:'application/json, text/event-stream','Content-Type':'application/json',
    Authorization:'Bearer '+token
  }
  let seq=0
  async function rpc(method,params) {
    const id=method==='notifications/initialized'?undefined:++seq
    const res=await request(endpoint,{
      method:'POST',headers:{...headers},redirect:'error',signal:AbortSignal.timeout(120000),
      body:JSON.stringify({jsonrpc:'2.0',id,method,params})
    })
    if(!res.ok)throw failure(res.status)
    if(!id){await res.body?.cancel();return}
    const reply=await rpcReply(res,id)
    if(reply?.id!==id || reply.error)throw failure(reply?.error?.code)
    if(method==='initialize'){
      const session=res.headers.get('mcp-session-id')
      if(session)headers['Mcp-Session-Id']=session
    }
    return reply.result
  }

  const init=await rpc('initialize',{protocolVersion:version,capabilities:{},clientInfo:{name:'OpenCamera',version:'1.0.0'}})
  if(![version,'2025-06-18','2025-03-26'].includes(init?.protocolVersion))throw failure()
  headers['MCP-Protocol-Version']=init.protocolVersion
  await rpc('notifications/initialized',{})
  const tools=new Set()
  let cursor
  for(let page=0;page<5;page++){
    const list=await rpc('tools/list',cursor?{cursor}:{})
    for(const tool of list.tools)tools.add(tool.name)
    cursor=list.nextCursor
    if(!cursor)break
  }
  if(!tools.has('market_price')&&!tools.has('search'))throw Error('authorization')
  let called=false
  return async (name,keyword)=>{
    if(!['market_price','search'].includes(name)||!tools.has(name))return null
    if(called)await pause(1200)
    called=true
    const args={keyword,filterCriteria:'单机身',userIntent:'查询'+keyword+'的二手单机身价格，排除套机、镜头、配件和故障机'}
    return unwrap(await rpc('tools/call',{name,arguments:args}))
  }
}
