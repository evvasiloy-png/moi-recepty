import {createApp} from './app.mjs';
const app=createApp({enabled:process.env.DEMO_RECOGNITION_ENABLED==='true',legalApproved:process.env.DEMO_LEGAL_APPROVED==='true',key:process.env.CLOUDRU_API_KEY,code:process.env.DEMO_ACCESS_CODE,origin:process.env.APP_ORIGIN,quotaFile:process.env.DEMO_QUOTA_FILE,limit:process.env.DEMO_DAILY_LIMIT,dist:process.env.STATIC_DIR||'dist'});
app.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('Recipe demo server is listening.'));
