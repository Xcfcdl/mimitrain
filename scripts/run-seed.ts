import { drizzle } from 'drizzle-orm/d1';
import { insertSeedData } from './seed-data';

// 本地开发环境使用
export async function runLocalSeed() {
  try {
    // 这里需要根据实际的本地数据库连接方式调整
    // 如果使用 wrangler dev，可以通过环境变量获取 D1 实例
    const db = drizzle(process.env.DB as any);
    
    console.log('开始向本地D1数据库插入示例数据...');
    await insertSeedData(db);
    console.log('本地示例数据插入完成！');
  } catch (error) {
    console.error('插入示例数据时出错:', error);
    throw error;
  }
}

// Cloudflare Workers 环境使用
export async function runProductionSeed(env: any) {
  try {
    const db = drizzle(env.DB);
    
    console.log('开始向生产D1数据库插入示例数据...');
    await insertSeedData(db);
    console.log('生产示例数据插入完成！');
  } catch (error) {
    console.error('插入示例数据时出错:', error);
    throw error;
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  runLocalSeed().catch(console.error);
}