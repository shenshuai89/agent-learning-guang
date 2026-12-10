import dotenv from "dotenv";
import pg from "pg";
dotenv.config({ path: ".env.local"});

const { Pool } = pg;

// 用 pg 这个包连接数据库，创建 Pool，用 pool.query 执行 sql
const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

async function query(text, params) {
    return pool.query(text, params);
}

export { pool, query };