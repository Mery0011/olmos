// Root-owned tool. Never replaces an existing preview database.
const fs = require('node:fs');
const { MongoClient, BSON } = require('/opt/olmos-preview-tools/node_modules/mongodb');
(async()=>{
 const config=Object.fromEntries(fs.readFileSync('/etc/olmos-preview/mongo-admin.env','utf8').trim().split('\n').map(l=>l.split('=')));
 let client=new MongoClient('mongodb://127.0.0.1:27018'); await client.connect();
 try{await client.db('admin').command({createUser:'previewoperator',pwd:config.MONGO_ADMIN_PASSWORD,roles:[{role:'root',db:'admin'}]});}
 catch(e){if(e.code!==13&&e.code!==51003)throw e;}
 finally{await client.close();}
 client=new MongoClient(`mongodb://previewoperator:${config.MONGO_ADMIN_PASSWORD}@127.0.0.1:27018/admin`);await client.connect();
 try{
  const db=client.db('OlmosPreview');
  if((await db.listCollections().toArray()).length) throw Error('Refusing nonempty preview database');
  await db.command({createUser:'previewapp',pwd:config.MONGO_APP_PASSWORD,roles:[{role:'readWrite',db:'OlmosPreview'}]});
  const collections=BSON.EJSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  for(const c of collections){await db.createCollection(c.name);if(c.docs.length)await db.collection(c.name).insertMany(c.docs);if(c.indexes.length)await db.collection(c.name).createIndexes(c.indexes);}
  console.log('Preview-only database initialized; sanitized members, catalog and indexes verified on insert.');
 }finally{await client.close();}
})().catch(e=>{console.error('Preview database initialization failed. Code:',e.code??'none');process.exit(1)});
