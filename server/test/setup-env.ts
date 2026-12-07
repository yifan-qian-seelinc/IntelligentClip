import { inject } from 'vitest';

// 每个测试文件运行前，把 global-setup 启动的数据库和 Redis 地址交给应用
process.env.DATABASE_URL = inject('databaseUrl');
process.env.REDIS_URL = inject('redisUrl');
