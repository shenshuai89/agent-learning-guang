import dotenv from 'dotenv';
import { MemoryClient } from 'mem0ai';
dotenv.config({ path: '.env.local' });
const USER_ID = 'demo-user';

function log(title, data) {
    console.log(`\n=== ${title} ===`);
    console.log(typeof data === 'string' ? data : JSON.stringify(data, null, 2));
}

async function main() {

    const client = new MemoryClient({ apiKey: process.env.MEM0_API_KEY });

    // 项目级开启多语言：记忆保留对话原始语言，而不是被抽取 prompt 统一翻成英文
    await client.updateProject({ multilingual: true });

    const conversation = [
        { role: 'user', content: '我是素食主义者，而且对坚果过敏。' },
        { role: 'assistant', content: '好的，我会记住你的饮食偏好。' },
        { role: 'user', content: '我住在北京，平时喜欢跑步。' },
        { role: 'assistant', content: '已记录：北京、爱好跑步。' },
    ];

    const before = (await client.getAll({ filters: { user_id: USER_ID }, pageSize: 1 })).count;

    const added = await client.add(conversation, {
        userId: USER_ID,
        // customInstructions 会拼进平台的抽取 prompt：强制用中文记录，不翻译成英文
        customInstructions: '请始终使用简体中文提取和记录记忆，保留对话的原始语言，不要翻译成英文。',
    });
    log('添加记忆（平台异步抽取中）', added);

    // add 是异步的：轮询等新记忆落库后再查询，否则 search/getAll 可能读到旧数据
    let allMemories = await client.getAll({
        filters: { user_id: USER_ID },
        pageSize: 10,
    });
    for (let i = 0; i < 10 && allMemories.count <= before; i++) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        allMemories = await client.getAll({
            filters: { user_id: USER_ID },
            pageSize: 10,
        });
    }

    const searchResult = await client.search('用户的饮食限制是什么？', {
        filters: { user_id: USER_ID },
        topK: 5,
    });
    log('搜索记忆', searchResult);

    log('列出全部记忆', allMemories);

    const firstMemory = allMemories.results?.[0] ?? searchResult.results?.[0];
    if (firstMemory?.id) {
        const memory = await client.get(firstMemory.id);
        log('获取单条记忆', memory);

        const updated = await client.update(firstMemory.id, {
            text: `${memory.memory ?? firstMemory.memory}（已通过示例脚本更新new）`,
        });
        log('更新记忆', updated);

        const history = await client.history(firstMemory.id);
        log('记忆变更历史', history);
    }

    if (process.argv.includes('--cleanup')) {
        const deleted = await client.deleteAll({ userId: USER_ID });
        log('清理测试数据', deleted);
    } else {
        console.log('\n提示: 运行 `node src/mem0-test.mjs --cleanup` 可删除本次测试用户的全部记忆');
    }
}

main().catch((error) => {
    console.error('\n执行失败:', error.message ?? error);
    if (error.suggestion) {
        console.error('建议:', error.suggestion);
    }
    process.exit(1);
});