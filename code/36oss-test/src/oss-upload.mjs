import dotenv from 'dotenv';
// import OSS from 'ali-oss';
import COS from 'cos-nodejs-sdk-v5';
import fs from 'fs';

dotenv.config({ path: '.env.local'});

const client = new COS({
    // yourRegion填写Bucket所在地域。以华东1（杭州）为例，Region填写为oss-cn-hangzhou。
    // region: process.env.OSS_REGION,
    // accessKeyId: process.env.OSS_ACCESS_KEY_ID,
    // accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
    // authorizationV4: true,
    // bucket: process.env.OSS_BUCKET,
    SecretId: process.env.OSS_ACCESS_KEY_ID,      // 对应 .env.local 里的 SecretId
    SecretKey: process.env.OSS_ACCESS_KEY_SECRET,    // 对应 SecretKey
});

async function putStream() {
    try {
        // 使用chunked encoding。使用putStream接口时，SDK默认会发起一个chunked encoding的HTTP PUT请求。
        let stream = fs.createReadStream('./yizi.png');
        // 填写Object完整路径，例如exampledir/exampleobject.txt。Object完整路径中不能包含Bucket名称。
        let result = await client.uploadFile({
            Bucket: process.env.OSS_BUCKET, // Bucket名称
            Region: process.env.OSS_REGION, // Bucket所在地域
            Key: 'yizi.png', // 上传到COS的路径
            FilePath: './yizi.png', // 本地文件路径
        });
        console.log(result);
    } catch (e) {
        console.log(e)
    }
}

putStream();