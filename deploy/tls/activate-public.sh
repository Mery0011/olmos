#!/usr/bin/env bash
# Operator-run public activation with syntax, TLS and read-only application checks.
set -euo pipefail
umask 077

wait_https() {
    local domain=$1 status=000 attempt
    # Reload is asynchronous: old workers can briefly return the maintenance page.
    for attempt in $(seq 1 15); do
        if status=$(curl --noproxy '*' --silent --show-error --output /dev/null --write-out '%{http_code}' --max-time 5 --header 'Connection: close' --resolve "$domain:443:127.0.0.1" "https://$domain/"); then
            if [[ $status == 200 ]]; then
                echo "$domain HTTPS status: $status"
                return 0
            fi
        fi
        sleep 1
    done
    echo "$domain HTTPS status: $status (expected 200)" >&2
    return 1
}

[[ $EUID == 0 && $# == 1 ]] || { echo 'Usage: sudo bash activate-public.sh olmos-public.conf'; exit 1; }
candidate=$(readlink -f "$1")
test -s "$candidate"
test -s /etc/letsencrypt/live/olmos.kr/fullchain.pem
test -s /etc/letsencrypt/live/olmos.kr/privkey.pem
test -f /etc/nginx/sites-available/olmos-acme
test "$(readlink -f /etc/nginx/sites-enabled/olmos-acme)" = /etc/nginx/sites-available/olmos-acme
systemctl is-active --quiet olmos-api.service
systemctl is-active --quiet olmos-web.service
curl --fail --silent --max-time 10 http://127.0.0.1:3000/ >/dev/null
curl --fail --silent --max-time 10 http://127.0.0.1:3007/ >/dev/null
for port in 3000 3007; do
    ss -H -ltn "sport = :$port" | /usr/bin/grep -q "127.0.0.1:$port"
    if ss -H -ltn "sport = :$port" | /usr/bin/grep -Eq "0\.0\.0\.0:$port|\*:$port|\[::\]:$port"; then
        echo 'Application port is not loopback-only; inspect first.'; exit 1
    fi
done
backup=$(mktemp -d /var/backups/olmos-public-XXXXXXXX)
cp -a /etc/nginx/sites-available/olmos-acme "$backup/olmos-acme"
success=false
changed=false
step='Nginx configuration validation'
cleanup() {
    if [[ $success != true && $changed == true ]]; then
        echo "Failed step: $step" >&2
        cp -a "$backup/olmos-acme" /etc/nginx/sites-available/olmos-acme
        if nginx -t && systemctl reload nginx; then
            echo 'Activation checks failed; previous public configuration restored.'
        else
            echo 'Rollback reload failed; inspect Nginx. Existing services/data preserved.'
        fi
    fi
}
trap cleanup EXIT
changed=true
install -m 644 "$candidate" /etc/nginx/sites-available/olmos-acme
nginx -t
systemctl reload nginx
for domain in olmos.kr www.olmos.kr api.olmos.kr; do
    step="$domain HTTPS readiness"
    wait_https "$domain"
    step="$domain HTTP redirect"
    redirect=$(curl --noproxy '*' --silent --show-error --output /dev/null --write-out '%{http_code}' --max-time 5 --resolve "$domain:80:127.0.0.1" "http://$domain/")
    [[ $redirect == 301 ]] || { echo "$domain HTTP status: $redirect (expected 301)" >&2; exit 1; }
    echo "$domain HTTPS: OK; HTTP redirect: OK"
done
step='Public catalog, images and WebSocket checks'
# Exercise the same public GraphQL/image URLs that the browser uses, without writes.
/usr/local/bin/node <<'NODE'
const https=require('node:https');
const WebSocket=require('/srv/olmos/backend/current/node_modules/ws');
function request(host,path,body) {
 return new Promise((resolve,reject)=>{
  const req=https.request({hostname:'127.0.0.1',servername:host,port:443,path,
   method:body?'POST':'GET',headers:{Host:host,...(body?{'Content-Type':'application/json'}:{})}},res=>{
    const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(chunks).toString()}));
   });req.setTimeout(15000,()=>req.destroy(new Error('Timeout')));req.on('error',reject);req.end(body);
 });
}
(async()=>{
 const query=JSON.stringify({query:'query PublicHealth($input:ProductsInquiry!){getProducts(input:$input){list{productImages} metaCounter{total}}}',variables:{input:{page:1,limit:1,sort:'createdAt',direction:'DESC',search:{}}}});
 for(const host of ['olmos.kr','www.olmos.kr','api.olmos.kr']) {
  const response=await request(host,'/graphql',query);
  console.log(`${host} GraphQL HTTP status: ${response.status}`);
  if(response.status!==200)throw new Error('GraphQL HTTP');
  const result=JSON.parse(response.body);
  if(result.errors||!result.data?.getProducts?.list?.length)throw new Error('GraphQL result');
  for(const image of result.data.getProducts.list[0].productImages){
   if(!image.startsWith('uploads/')||image.split('/').includes('..'))throw new Error('Unexpected image path');
   const path=(host==='api.olmos.kr'?'/':'/backend/')+image.split('/').map(encodeURIComponent).join('/');
   if((await request(host,path)).status!==200)throw new Error('Image read');
  }
 }
 for(const path of ['/_next/image?url=%2Fimg%2Ficons%2Fdiamond.svg&w=640&q=75','/kr/_next/image?url=%2Fimg%2Ficons%2Fdiamond.svg&w=640&q=75']){
  if((await request('olmos.kr',path)).status!==404)throw new Error('Optimizer guard');
 }
 for(const host of ['olmos.kr','api.olmos.kr']) {
  await new Promise((resolve,reject)=>{
   const ws=new WebSocket(`wss://${host}/chat`,{family:4,autoSelectFamily:false,handshakeTimeout:10000,lookup:(name,options,callback)=>callback(null,'127.0.0.1',4)});
   ws.once('error',reject);ws.once('open',()=>{ws.close();resolve();});
  });
  console.log(`${host} secure WebSocket handshake: OK`);
 }
 console.log('Public catalog, images and secure WebSocket handshake: OK');
})().catch(()=>{console.error('Public application checks failed (details withheld).');process.exitCode=1;});
NODE
success=true
echo 'Public routing: active'
echo 'App ports: loopback only'
echo 'Database, credentials, app releases and preview: unchanged'
echo "Previous public configuration: $backup/olmos-acme"
echo 'Existing dependency findings remain; this routing change is not a dependency patch.'
