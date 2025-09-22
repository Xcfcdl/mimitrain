#!/usr/bin/env python3
"""
激活码生成器
基于ECDSA数字签名的安全激活码生成系统

功能：
1. 生成ECDSA密钥对
2. 生成安全的激活码
3. 验证激活码的有效性
4. 管理激活码数据库

作者：AI Assistant
日期：2025年9月21日
"""

import os
import uuid
import json
import sqlite3
from datetime import datetime, timedelta
from typing import Optional, Tuple, Dict, Any
import argparse

try:
    import base58
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives import serialization
except ImportError as e:
    print("❌ 缺少必要的依赖库，请运行以下命令安装：")
    print("pip install cryptography base58")
    exit(1)


class ActivationCodeGenerator:
    """激活码生成器类"""
    
    def __init__(self, db_path: str = "activation_codes.db"):
        self.db_path = db_path
        self.private_key_file = "private_key.pem"
        self.public_key_file = "public_key.pem"
        self._init_database()
    
    def _init_database(self):
        """初始化数据库"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS activation_codes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT UNIQUE NOT NULL,
                payload TEXT NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT,
                is_used BOOLEAN DEFAULT FALSE,
                used_at TEXT,
                user_info TEXT,
                notes TEXT
            )
        ''')
        
        conn.commit()
        conn.close()
        print("✅ 数据库初始化完成")
    
    def generate_keys(self) -> Tuple[str, str]:
        """生成ECDSA密钥对"""
        print("🔑 正在生成ECDSA P-256密钥对...")
        
        # 生成私钥
        private_key = ec.generate_private_key(ec.SECP256R1())
        public_key = private_key.public_key()
        
        # 序列化私钥
        private_pem = private_key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption()
        )
        
        # 序列化公钥
        public_pem = public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo
        )
        
        # 保存到文件
        with open(self.private_key_file, "wb") as f:
            f.write(private_pem)
        with open(self.public_key_file, "wb") as f:
            f.write(public_pem)
        
        # 设置私钥文件权限（仅所有者可读）
        os.chmod(self.private_key_file, 0o600)
        
        print(f"✅ 密钥对已生成并保存：")
        print(f"   私钥: {self.private_key_file}")
        print(f"   公钥: {self.public_key_file}")
        print("⚠️  请妥善保管私钥文件，不要泄露给他人！")
        
        return private_pem.decode('utf-8'), public_pem.decode('utf-8')
    
    def load_private_key(self) -> Optional[ec.EllipticCurvePrivateKey]:
        """加载私钥"""
        try:
            with open(self.private_key_file, "rb") as f:
                private_key = serialization.load_pem_private_key(
                    f.read(),
                    password=None
                )
            return private_key
        except FileNotFoundError:
            print(f"❌ 私钥文件 {self.private_key_file} 不存在")
            return None
        except Exception as e:
            print(f"❌ 加载私钥失败: {e}")
            return None
    
    def generate_activation_code(self, 
                               expires_days: Optional[int] = None,
                               notes: str = "") -> Optional[str]:
        """生成激活码"""
        private_key = self.load_private_key()
        if not private_key:
            return None
        
        # 生成唯一的payload（UUID）
        payload = uuid.uuid4().bytes
        payload_hex = payload.hex()
        
        # 使用私钥签名
        try:
            signature = private_key.sign(
                payload,
                ec.ECDSA(hashes.SHA256())
            )
        except Exception as e:
            print(f"❌ 签名失败: {e}")
            return None
        
        # 组合数据并编码
        combined_data = payload + signature
        encoded_code = base58.b58encode(combined_data).decode('utf-8')
        
        # 格式化激活码（每6个字符用-分隔）
        formatted_code = "-".join([encoded_code[i:i+6] for i in range(0, len(encoded_code), 6)])
        
        # 计算过期时间
        created_at = datetime.now().isoformat()
        expires_at = None
        if expires_days:
            expires_at = (datetime.now() + timedelta(days=expires_days)).isoformat()
        
        # 保存到数据库
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            cursor.execute('''
                INSERT INTO activation_codes 
                (code, payload, created_at, expires_at, notes)
                VALUES (?, ?, ?, ?, ?)
            ''', (formatted_code, payload_hex, created_at, expires_at, notes))
            
            conn.commit()
            conn.close()
            
            print(f"🎉 激活码生成成功: {formatted_code}")
            if expires_at:
                print(f"   过期时间: {expires_at}")
            if notes:
                print(f"   备注: {notes}")
            
            return formatted_code
            
        except sqlite3.IntegrityError:
            print("❌ 激活码已存在（极小概率事件）")
            return None
        except Exception as e:
            print(f"❌ 保存激活码失败: {e}")
            return None
    
    def verify_activation_code(self, code: str) -> Dict[str, Any]:
        """验证激活码"""
        if not code or not isinstance(code, str):
            return {"valid": False, "error": "无效的激活码格式"}
        
        # 清理激活码格式
        cleaned_code = code.replace("-", "").replace(" ", "")
        
        try:
            # Base58解码
            decoded_data = base58.b58decode(cleaned_code)
            
            # 检查数据长度
            if len(decoded_data) != 80:  # 16字节payload + 64字节签名
                return {"valid": False, "error": "激活码长度不正确"}
            
            # 分离payload和签名
            payload = decoded_data[:16]
            signature = decoded_data[16:]
            
            # 加载公钥进行验证
            try:
                with open(self.public_key_file, "rb") as f:
                    public_key = serialization.load_pem_public_key(f.read())
            except FileNotFoundError:
                return {"valid": False, "error": "公钥文件不存在"}
            
            # 验证签名
            try:
                public_key.verify(
                    signature,
                    payload,
                    ec.ECDSA(hashes.SHA256())
                )
            except Exception:
                return {"valid": False, "error": "签名验证失败"}
            
            # 查询数据库状态
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            cursor.execute('''
                SELECT * FROM activation_codes WHERE code = ?
            ''', (code,))
            
            result = cursor.fetchone()
            conn.close()
            
            if not result:
                return {"valid": False, "error": "激活码不在数据库中"}
            
            # 解析数据库记录
            (id, db_code, payload_hex, created_at, expires_at, 
             is_used, used_at, user_info, notes) = result
            
            # 检查是否已使用
            if is_used:
                return {
                    "valid": False, 
                    "error": "激活码已被使用",
                    "used_at": used_at
                }
            
            # 检查是否过期
            if expires_at:
                expire_time = datetime.fromisoformat(expires_at)
                if datetime.now() > expire_time:
                    return {
                        "valid": False,
                        "error": "激活码已过期",
                        "expires_at": expires_at
                    }
            
            return {
                "valid": True,
                "payload": payload.hex(),
                "created_at": created_at,
                "expires_at": expires_at,
                "notes": notes
            }
            
        except Exception as e:
            return {"valid": False, "error": f"验证过程出错: {str(e)}"}
    
    def use_activation_code(self, code: str, user_info: str = "") -> bool:
        """使用激活码（标记为已使用）"""
        # 先验证激活码
        verification = self.verify_activation_code(code)
        if not verification["valid"]:
            print(f"❌ 无法使用激活码: {verification['error']}")
            return False
        
        # 标记为已使用
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            cursor.execute('''
                UPDATE activation_codes 
                SET is_used = TRUE, used_at = ?, user_info = ?
                WHERE code = ?
            ''', (datetime.now().isoformat(), user_info, code))
            
            conn.commit()
            conn.close()
            
            print(f"✅ 激活码已成功使用: {code}")
            return True
            
        except Exception as e:
            print(f"❌ 标记激活码使用状态失败: {e}")
            return False
    
    def list_codes(self, show_used: bool = False, limit: int = 50):
        """列出激活码"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        if show_used:
            cursor.execute('''
                SELECT * FROM activation_codes 
                ORDER BY created_at DESC 
                LIMIT ?
            ''', (limit,))
        else:
            cursor.execute('''
                SELECT * FROM activation_codes 
                WHERE is_used = FALSE
                ORDER BY created_at DESC 
                LIMIT ?
            ''', (limit,))
        
        results = cursor.fetchall()
        conn.close()
        
        if not results:
            print("📝 没有找到激活码")
            return
        
        print(f"\n📋 激活码列表 (显示 {len(results)} 条记录):")
        print("-" * 100)
        
        for result in results:
            (id, code, payload, created_at, expires_at, 
             is_used, used_at, user_info, notes) = result
            
            status = "✅ 已使用" if is_used else "🟢 未使用"
            expire_info = f"过期: {expires_at}" if expires_at else "永不过期"
            
            print(f"ID: {id}")
            print(f"激活码: {code}")
            print(f"状态: {status}")
            print(f"创建时间: {created_at}")
            print(f"{expire_info}")
            if notes:
                print(f"备注: {notes}")
            if is_used and used_at:
                print(f"使用时间: {used_at}")
            if user_info:
                print(f"用户信息: {user_info}")
            print("-" * 50)
    
    def export_public_key_for_js(self):
        """导出公钥供JavaScript使用"""
        try:
            with open(self.public_key_file, "r") as f:
                public_key_content = f.read()
            
            js_code = f'''
// 将此公钥内容复制到您的Cloudflare Worker中
const PUBLIC_KEY_PEM = `{public_key_content.strip()}`;

console.log("公钥已准备就绪，可用于验证激活码");
'''
            
            with open("public_key_for_js.js", "w") as f:
                f.write(js_code)
            
            print("✅ 公钥已导出到 public_key_for_js.js")
            print("📋 请将此文件中的公钥内容复制到您的Cloudflare Worker中")
            
        except FileNotFoundError:
            print("❌ 公钥文件不存在，请先生成密钥对")


def main():
    """主函数"""
    parser = argparse.ArgumentParser(description="激活码生成器")
    parser.add_argument("--init", action="store_true", help="初始化密钥对")
    parser.add_argument("--generate", "-g", type=int, metavar="COUNT", 
                       help="生成指定数量的激活码")
    parser.add_argument("--expires", "-e", type=int, metavar="DAYS",
                       help="激活码过期天数")
    parser.add_argument("--notes", "-n", type=str, default="",
                       help="激活码备注")
    parser.add_argument("--verify", "-v", type=str, metavar="CODE",
                       help="验证指定的激活码")
    parser.add_argument("--use", "-u", type=str, metavar="CODE",
                       help="使用指定的激活码")
    parser.add_argument("--list", "-l", action="store_true",
                       help="列出未使用的激活码")
    parser.add_argument("--list-all", action="store_true",
                       help="列出所有激活码")
    parser.add_argument("--export-key", action="store_true",
                       help="导出公钥供JavaScript使用")
    
    args = parser.parse_args()
    
    generator = ActivationCodeGenerator()
    
    if args.init:
        generator.generate_keys()
        return
    
    if args.export_key:
        generator.export_public_key_for_js()
        return
    
    if args.generate:
        print(f"🚀 正在生成 {args.generate} 个激活码...")
        for i in range(args.generate):
            code = generator.generate_activation_code(
                expires_days=args.expires,
                notes=args.notes
            )
            if not code:
                print(f"❌ 第 {i+1} 个激活码生成失败")
                break
        return
    
    if args.verify:
        result = generator.verify_activation_code(args.verify)
        if result["valid"]:
            print(f"✅ 激活码有效: {args.verify}")
            print(f"   创建时间: {result.get('created_at', 'N/A')}")
            if result.get('expires_at'):
                print(f"   过期时间: {result['expires_at']}")
            if result.get('notes'):
                print(f"   备注: {result['notes']}")
        else:
            print(f"❌ 激活码无效: {result['error']}")
        return
    
    if args.use:
        generator.use_activation_code(args.use)
        return
    
    if args.list:
        generator.list_codes(show_used=False)
        return
    
    if args.list_all:
        generator.list_codes(show_used=True)
        return
    
    # 如果没有指定参数，显示帮助
    parser.print_help()


if __name__ == "__main__":
    main()