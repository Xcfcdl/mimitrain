import fs from 'fs';
import path from 'path';

// 读取导出的激活码数据
const exportFile = './activation_code_system/activation_codes_export.sql';
const sqlContent = fs.readFileSync(exportFile, 'utf8');

// 解析SQL语句并转换为批量插入
const insertStatements = sqlContent.trim().split('\n').filter(line => line.trim());

console.log(`准备上传 ${insertStatements.length} 个激活码到 D1 数据库...`);

// 分批处理，每批100个
const batchSize = 100;
const batches = [];

for (let i = 0; i < insertStatements.length; i += batchSize) {
  const batch = insertStatements.slice(i, i + batchSize);
  batches.push(batch.join('\n'));
}

console.log(`分为 ${batches.length} 批次处理`);

// 生成wrangler命令
batches.forEach((batch, index) => {
  const filename = `batch_${index + 1}.sql`;
  fs.writeFileSync(filename, batch);
  console.log(`生成批次文件: ${filename}`);
});

console.log('\n执行以下命令上传到D1:');
batches.forEach((_, index) => {
  const filename = `batch_${index + 1}.sql`;
  console.log(`wrangler d1 execute mimi-train-db --file=${filename}`);
});