const REQUEST_TIMEOUT_MS = 15000
const DEFAULT_POLL_INTERVAL_MS = 3000
const DEFAULT_MAX_WAIT_MS = 20 * 60 * 1000

function wait(ms){
    return new Promise(resolve=>setTimeout(resolve,ms))
}

async function requestJson(url){
    let response
    try{
        response=await fetch(url,{signal:AbortSignal.timeout(REQUEST_TIMEOUT_MS)})
    }catch(error){
        throw new Error(`BSE request failed: ${error.message}`)
    }

    const responseBody=await response.text()
    let data
    try{
        data=JSON.parse(responseBody)
    }catch(error){
        throw new Error(`BSE endpoint returned invalid JSON: ${error.message}`)
    }

    if(!response.ok && response.status!==202){
        throw new Error(`BSE endpoint returned HTTP ${response.status}: ${responseBody.slice(0,200)}`)
    }

    return data
}

function getCompletedData(response){
    if(response?.status==='failed'){
        throw new Error(response.error || 'BSE trade request failed')
    }

    if(response?.status==='completed'){
        const data=response.data ?? response.result ?? (response.trades ? {trades:response.trades} : undefined)
        if(data===undefined){
            throw new Error('BSE marked the job complete without returning trade data')
        }
        return {completed:true,data}
    }

    if(Array.isArray(response) || Array.isArray(response?.trades) || Array.isArray(response?.data)){
        return {completed:true,data:response}
    }

    return {completed:false}
}

async function bsefetchdata(url,{pollIntervalMs=DEFAULT_POLL_INTERVAL_MS,maxWaitMs=DEFAULT_MAX_WAIT_MS}={}){
    const initialResponse=await requestJson(url)
    const initialResult=getCompletedData(initialResponse)
    if(initialResult.completed) return initialResult.data

    const bseJobId=initialResponse?.jobId
    if((typeof bseJobId!=='string' && typeof bseJobId!=='number') || String(bseJobId).length===0){
        throw new Error('BSE start response must include a jobId or completed trade data')
    }

    const statusUrl=new URL(url)
    statusUrl.pathname=`${statusUrl.pathname.replace(/\/+$/,'')}/${encodeURIComponent(String(bseJobId))}`
    statusUrl.search=''
    const deadline=Date.now()+maxWaitMs

    while(Date.now()<deadline){
        await wait(Math.min(pollIntervalMs,deadline-Date.now()))
        const statusResponse=await requestJson(statusUrl)
        const result=getCompletedData(statusResponse)
        if(result.completed) return result.data

        if(!['pending','queued','processing'].includes(statusResponse?.status)){
            throw new Error(`BSE returned an unsupported job status: ${statusResponse?.status || 'missing'}`)
        }
    }

    throw new Error(`BSE job ${bseJobId} did not complete within ${Math.ceil(maxWaitMs/60000)} minutes`)
}

module.exports={bsefetchdata}
