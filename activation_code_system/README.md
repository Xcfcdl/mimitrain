# 激活码生成器

基于ECDSA数字签名的安全激活码生成和验证系统。

## 功能特性

- 🔐 **安全性高**：使用ECDSA P-256椭圆曲线数字签名算法
- 🎯 **防篡改**：任何对激活码的修改都会导致验证失败
- 📱 **用户友好**：使用Base58编码，避免易混淆字符
- 💾 **数据库管理**：SQLite数据库存储激活码状态
- ⏰ **过期控制**：支持设置激活码过期时间
- 🌐 **云端验证**：提供Cloudflare Worker验证脚本

## 快速开始

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

### 2. 初始化密钥对

```bash
python activation_code_generator.py --init
```

这将生成两个文件：
- `private_key.pem` - 私钥（请妥善保管，不要泄露）
- `public_key.pem` - 公钥（用于验证）

### 3. 生成激活码

```bash
# 生成1个永久有效的激活码
python activation_code_generator.py --generate 1

# 生成5个30天有效期的激活码
python activation_code_generator.py --generate 5 --expires 30 --notes "测试用激活码"
```

### 4. 验证激活码

```bash
python activation_code_generator.py --verify "XXXXXX-XXXXXX-XXXXXX-XXXXXX"
```

### 5. 查看激活码列表

```bash
# 查看未使用的激活码
python activation_code_generator.py --list

# 查看所有激活码
python activation_code_generator.py --list-all
```

## 命令行参数

| 参数 | 说明 | 示例 |
|------|------|------|
| `--init` | 初始化密钥对 | `--init` |
| `--generate COUNT` | 生成指定数量的激活码 | `--generate 10` |
| `--expires DAYS` | 设置过期天数 | `--expires 30` |
| `--notes TEXT` | 添加备注信息 | `--notes "VIP用户"` |
| `--verify CODE` | 验证激活码 | `--verify "ABC123-DEF456"` |
| `--use CODE` | 使用激活码（标记为已使用） | `--use "ABC123-DEF456"` |
| `--list` | 列出未使用的激活码 | `--list` |
| `--list-all` | 列出所有激活码 | `--list-all` |
| `--export-key` | 导出公钥供JavaScript使用 | `--export-key` |

## Cloudflare Worker部署

### 1. 导出公钥

```bash
python activation_code_generator.py --export-key
```

### 2. 配置Worker

1. 将生成的公钥内容复制到 `cloudflare_worker_verify.js` 中的 `PUBLIC_KEY_PEM` 常量
2. 安装依赖：`npm install bs58`
3. 部署到Cloudflare Worker

### 3. API使用

```bash
# GET方式验证
curl "https://your-worker.your-subdomain.workers.dev/verify?code=YOUR-CODE"

# POST方式验证
curl -X POST "https://your-worker.your-subdomain.workers.dev/verify" \
  -H "Content-Type: application/json" \
  -d '{"code":"YOUR-CODE"}'

# 健康检查
curl "https://your-worker.your-subdomain.workers.dev/health"

# 查看API文档
curl "https://your-worker.your-subdomain.workers.dev/docs"
```

## 安全考虑

### 私钥安全
- 私钥文件权限已设置为仅所有者可读（600）
- 请将私钥存储在安全的位置
- 不要将私钥提交到版本控制系统

### 验证流程
1. **加密验证**：验证激活码的数字签名
2. **数据库检查**：确认激活码未被使用且未过期
3. **使用标记**：成功激活后标记为已使用

### 生产环境建议
- 使用环境变量存储私钥
- 实现速率限制防止暴力破解
- 添加日志记录和监控
- 定期轮换密钥对

## 技术原理

### 激活码结构
```
激活码 = Base58编码(UUID(16字节) + ECDSA签名(64字节))
```

### 验证过程
1. Base58解码激活码
2. 分离UUID和签名
3. 使用公钥验证签名
4. 检查数据库状态（未使用、未过期）

### 数据库结构
```sql
CREATE TABLE activation_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,           -- 激活码
    payload TEXT NOT NULL,               -- UUID载荷
    created_at TEXT NOT NULL,            -- 创建时间
    expires_at TEXT,                     -- 过期时间
    is_used BOOLEAN DEFAULT FALSE,       -- 是否已使用
    used_at TEXT,                        -- 使用时间
    user_info TEXT,                      -- 用户信息
    notes TEXT                           -- 备注
);
```

## 示例输出

### 生成激活码
```
🎉 激活码生成成功: 2Hs8Qm-7vKpN3-RtYwE9-Zx4Bc6-Df2Gh5-Jk8Lm1-Np9Qr4-St7Uv2-Wx5Yz8-Ab3Cd6-Ef9Gh2-Ij5Kl8
   过期时间: 2025-10-21T13:00:00.000000
   备注: VIP用户激活码
```

### 验证激活码
```
✅ 激活码有效: 2Hs8Qm-7vKpN3-RtYwE9-Zx4Bc6-Df2Gh5-Jk8Lm1-Np9Qr4-St7Uv2-Wx5Yz8-Ab3Cd6-Ef9Gh2-Ij5Kl8
   创建时间: 2025-09-21T13:00:00.000000
   过期时间: 2025-10-21T13:00:00.000000
   备注: VIP用户激活码
```

## 故障排除

### 常见问题

1. **ImportError: No module named 'cryptography'**
   ```bash
   pip install cryptography base58
   ```

2. **私钥文件不存在**
   ```bash
   python activation_code_generator.py --init
   ```

3. **激活码验证失败**
   - 检查激活码格式是否正确
   - 确认使用了正确的公钥
   - 验证激活码是否已过期或被使用

4. **Cloudflare Worker部署问题**
   - 确认已安装bs58依赖
   - 检查公钥格式是否正确
   - 查看Worker日志获取详细错误信息

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request来改进这个项目。

## 更新日志

### v1.0.0 (2025-09-21)
- 初始版本发布
- 支持ECDSA激活码生成和验证
- 提供Cloudflare Worker验证脚本
- 完整的命令行工具
- SQLite数据库管理