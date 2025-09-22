#!/usr/bin/env python3
"""
激活码生成器测试示例

此脚本演示如何使用激活码生成器的各种功能
"""

import os
import sys
from activation_code_generator import ActivationCodeGenerator

def test_full_workflow():
    """测试完整的激活码工作流程"""
    print("🧪 开始测试激活码生成器...")
    
    # 创建生成器实例
    generator = ActivationCodeGenerator(db_path="test_activation_codes.db")
    
    # 1. 生成密钥对（如果不存在）
    if not os.path.exists("private_key.pem"):
        print("\n📋 步骤1: 生成密钥对")
        generator.generate_keys()
    else:
        print("\n📋 步骤1: 密钥对已存在，跳过生成")
    
    # 2. 生成测试激活码
    print("\n📋 步骤2: 生成测试激活码")
    test_codes = []
    
    # 生成永久有效的激活码
    code1 = generator.generate_activation_code(notes="测试用永久激活码")
    if code1:
        test_codes.append(code1)
        print(f"✅ 永久激活码: {code1}")
    
    # 生成30天有效期的激活码
    code2 = generator.generate_activation_code(expires_days=30, notes="测试用30天激活码")
    if code2:
        test_codes.append(code2)
        print(f"✅ 30天激活码: {code2}")
    
    # 生成7天有效期的激活码
    code3 = generator.generate_activation_code(expires_days=7, notes="测试用7天激活码")
    if code3:
        test_codes.append(code3)
        print(f"✅ 7天激活码: {code3}")
    
    # 3. 验证激活码
    print("\n📋 步骤3: 验证激活码")
    for i, code in enumerate(test_codes, 1):
        result = generator.verify_activation_code(code)
        if result["valid"]:
            print(f"✅ 激活码 {i} 验证成功")
            print(f"   载荷: {result['payload']}")
            print(f"   创建时间: {result['created_at']}")
            if result.get('expires_at'):
                print(f"   过期时间: {result['expires_at']}")
        else:
            print(f"❌ 激活码 {i} 验证失败: {result['error']}")
    
    # 4. 测试无效激活码
    print("\n📋 步骤4: 测试无效激活码")
    invalid_codes = [
        "INVALID-CODE-123",
        "2Hs8Qm-TAMPERED-CODE",
        "",
        None
    ]
    
    for invalid_code in invalid_codes:
        result = generator.verify_activation_code(invalid_code)
        if not result["valid"]:
            print(f"✅ 正确识别无效码: {invalid_code} - {result['error']}")
        else:
            print(f"❌ 错误接受无效码: {invalid_code}")
    
    # 5. 使用激活码
    print("\n📋 步骤5: 使用激活码")
    if test_codes:
        first_code = test_codes[0]
        success = generator.use_activation_code(first_code, "测试用户")
        if success:
            print(f"✅ 激活码使用成功: {first_code}")
            
            # 再次验证已使用的激活码
            result = generator.verify_activation_code(first_code)
            if not result["valid"] and "已被使用" in result["error"]:
                print("✅ 正确识别已使用的激活码")
            else:
                print("❌ 未能正确识别已使用的激活码")
    
    # 6. 列出激活码
    print("\n📋 步骤6: 列出激活码")
    generator.list_codes(show_used=True, limit=10)
    
    # 7. 导出公钥
    print("\n📋 步骤7: 导出公钥供JavaScript使用")
    generator.export_public_key_for_js()
    
    print("\n🎉 测试完成！")
    print("\n📝 测试文件说明：")
    print("   - test_activation_codes.db: 测试数据库")
    print("   - private_key.pem: 私钥文件")
    print("   - public_key.pem: 公钥文件")
    print("   - public_key_for_js.js: JavaScript公钥文件")
    
    return True

def test_edge_cases():
    """测试边界情况"""
    print("\n🔍 测试边界情况...")
    
    generator = ActivationCodeGenerator(db_path="test_activation_codes.db")
    
    # 测试格式变化
    if os.path.exists("private_key.pem"):
        code = generator.generate_activation_code(notes="格式测试")
        if code:
            # 测试不同格式的相同激活码
            formats_to_test = [
                code,  # 原始格式
                code.replace("-", ""),  # 无分隔符
                code.lower(),  # 小写
                code.upper(),  # 大写
                " " + code + " ",  # 前后空格
            ]
            
            print("🧪 测试不同格式的相同激活码:")
            for fmt in formats_to_test:
                result = generator.verify_activation_code(fmt)
                status = "✅" if result["valid"] else "❌"
                print(f"   {status} '{fmt}' -> {result['valid']}")

def cleanup_test_files():
    """清理测试文件"""
    test_files = [
        "test_activation_codes.db",
        "private_key.pem",
        "public_key.pem", 
        "public_key_for_js.js"
    ]
    
    print("\n🧹 清理测试文件...")
    for file in test_files:
        if os.path.exists(file):
            os.remove(file)
            print(f"   删除: {file}")

if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="激活码生成器测试")
    parser.add_argument("--cleanup", action="store_true", help="清理测试文件")
    parser.add_argument("--edge-cases", action="store_true", help="测试边界情况")
    
    args = parser.parse_args()
    
    if args.cleanup:
        cleanup_test_files()
    elif args.edge_cases:
        test_edge_cases()
    else:
        # 运行完整测试
        try:
            test_full_workflow()
            if input("\n是否测试边界情况? (y/N): ").lower() == 'y':
                test_edge_cases()
        except KeyboardInterrupt:
            print("\n\n测试被用户中断")
        except Exception as e:
            print(f"\n❌ 测试过程中发生错误: {e}")
        finally:
            if input("\n是否清理测试文件? (y/N): ").lower() == 'y':
                cleanup_test_files()