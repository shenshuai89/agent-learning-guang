/**
 * 图像理解 — qwen-vl-plus
 * DashScope OpenAI 兼容接口 + ChatOpenAI
 */
import dotenv from 'dotenv';
import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage } from '@langchain/core/messages';
dotenv.config({ path: '.env.local' });

const model = new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'qwen3.8-omni-flash',
    configuration: {
        baseURL: process.env.OPENAI_BASE_URL,
    },
});

// const model = new ChatOpenAI({
//     apiKey: process.env.DASHSEEK_API_KEY,
//     model: 'deepseek-flash',
//     configuration: {
//         baseURL: "https://api.deepseek.com",
//     },
// });

const response = await model.invoke([
    new HumanMessage({
        content: [
            { type: 'text', text: '详细描述这张图片的内容' },
            {
                type: 'image_url',
                image_url: {
                    url: 'https://dashscope.oss-cn-beijing.aliyuncs.com/images/dog_and_girl.jpeg',
                },
            },
        ],
    }),
]);

console.log('model: deepseek-flash');
console.log(response.content);