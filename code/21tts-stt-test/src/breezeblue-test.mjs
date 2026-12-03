import dotenv from "dotenv";
import { BreezeBlueClient } from "@breeze.blue/sdk";
import { save } from "@breeze.blue/sdk/node";

dotenv.config({ path: ".env.local" });

const client = new BreezeBlueClient({
    apiKey: process.env.BREEZE_API_KEY,
});

const audio = await client.textToSpeech.convert(
    // "voc_wksrhb64uz4d",
    "voc_qpwdsar7vpyb",
    { text: "下班路上，我还在为晚霞开心。突然电话响起：系统崩了。我的心一下揪紧，冲进办公室时几乎要绝望。可当大家一起排查、重启，屏幕终于恢复正常，我长长松了口气，笑着说：还好，我们没放弃。" },
    { outputFormat: "mp3" },
);

await save(audio, "./src/out.mp3");