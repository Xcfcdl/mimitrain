/**
 * Cloudflare Worker 激活码验证脚本
 * 
 * 此脚本用于在Cloudflare Worker中验证激活码的有效性
 * 需要配合Python生成的公钥使用
 * 
 * 使用方法：
 * 1. 将Python脚本生成的公钥内容替换下面的PUBLIC_KEY_PEM
 * 2. 部署到Cloudflare Worker
 * 3. 通过API调用验证激活码
 */

import bs58 from 'bs58';

// 🔑 将Python脚本生成的公钥内容粘贴到这里
// 请替换为您自己的公钥！
const PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE... (请替换为您的公钥内容) ...
-----END PUBLIC KEY-----`;

// ECDSA参数配置
const ecImportParams = {
  name: 'ECDSA',
  namedCurve: 'P-256', // 对应Python中的SECP256R1
};

const ecVerifyParams = {
  name: 'ECDSA',
  hash: { name: 'SHA-256' },
};

/**
 * 将PEM格式的公钥转换为WebCrypto API可用的CryptoKey对象
 * @param {string} pem - PEM格式的公钥字符串
 * @returns {Promise<CryptoKey>} - CryptoKey对象
 */
async function importPublicKey(pem) {
  const pemHeader = "-----BEGIN PUBLIC KEY-----";
  const pemFooter = "-----END PUBLIC KEY-----";
  const pemContents = pem.substring(pemHeader.length, pem.lastIndexOf(pemFooter)).trim();
  
  // 将Base64字符串转换为ArrayBuffer
  const binaryDer = str2ab(atob(pemContents));

  return await crypto.subtle.importKey(
    'spki', // SubjectPublicKeyInfo格式
    binaryDer,
    ecImportParams,
    true, // extractable
    ['verify'] // 仅用于验证
  );
}

/**
 * 字符串转ArrayBuffer的辅助函数
 * @param {string} str - 输入字符串
 * @returns {ArrayBuffer} - 转换后的ArrayBuffer
 */
function str2ab(str) {
  const buf = new ArrayBuffer(str.length);
  const bufView = new Uint8Array(buf);
  for (let i = 0, strLen = str.length; i < strLen; i++) {
    bufView[i] = str.charCodeAt(i);
  }
  return buf;
}

/**
 * 验证激活码的有效性
 * @param {string} code - 用户提交的激活码
 * @param {CryptoKey} publicKey - 用于验证的公钥
 * @returns {Promise<{isValid: boolean, payload: string | null, error?: string}>}
 */
async function verifyActivationCode(code, publicKey) {
  if (!code || typeof code !== 'string') {
    return { isValid: false, payload: null, error: '无效的激活码格式' };
  }

  try {
    // 清理激活码格式（移除分隔符和空格）
    const cleanedCode = code.replace(/[-\s]/g, '');
    
    // Base58解码
    const decodedData = bs58.decode(cleanedCode);

    // 验证数据长度（16字节payload + 64字节签名 = 80字节）
    if (decodedData.length !== 80) {
      return { 
        isValid: false, 
        payload: null, 
        error: `解码后的数据长度不正确，期望80字节，实际${decodedData.length}字节` 
      };
    }

    // 分离payload和签名
    const payload = decodedData.slice(0, 16);
    const signature = decodedData.slice(16);

    // 使用公钥验证签名
    const isValid = await crypto.subtle.verify(
      ecVerifyParams,
      publicKey,
      signature,
      payload
    );

    return { 
      isValid, 
      payload: isValid ? Array.from(payload).map(b => b.toString(16).padStart(2, '0')).join('') : null 
    };

  } catch (error) {
    console.error('验证过程中发生错误:', error);
    return { 
      isValid: false, 
      payload: null, 
      error: `验证过程出错: ${error.message}` 
    };
  }
}

/**
 * 处理CORS预检请求
 * @param {Request} request - 请求对象
 * @returns {Response} - CORS响应
 */
function handleCORS(request) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  return corsHeaders;
}

/**
 * 创建JSON响应
 * @param {Object} data - 响应数据
 * @param {number} status - HTTP状态码
 * @param {Object} additionalHeaders - 额外的响应头
 * @returns {Response} - JSON响应
 */
function jsonResponse(data, status = 200, additionalHeaders = {}) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders,
      ...additionalHeaders,
    },
  });
}

/**
 * Cloudflare Worker主入口
 */
export default {
  async fetch(request, env, ctx) {
    // 处理CORS预检请求
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: handleCORS(request) });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // 导入公钥（在生产环境中建议缓存此操作）
      const publicKeyObj = await importPublicKey(PUBLIC_KEY_PEM);

      // API路由处理
      if (path === '/verify' || path === '/') {
        // 验证激活码API
        let activationCode;

        if (request.method === 'GET') {
          // 从查询参数获取激活码
          activationCode = url.searchParams.get('code');
        } else if (request.method === 'POST') {
          // 从POST请求体获取激活码
          const contentType = request.headers.get('content-type');
          
          if (contentType && contentType.includes('application/json')) {
            const body = await request.json();
            activationCode = body.code;
          } else {
            const formData = await request.formData();
            activationCode = formData.get('code');
          }
        }

        if (!activationCode) {
          return jsonResponse({
            success: false,
            error: '请提供激活码',
            usage: {
              'GET': '?code=YOUR-ACTIVATION-CODE',
              'POST': '{"code": "YOUR-ACTIVATION-CODE"}'
            }
          }, 400);
        }

        // 验证激活码
        const result = await verifyActivationCode(activationCode, publicKeyObj);

        if (result.isValid) {
          // ⚠️ 重要提醒：在实际应用中，您还需要：
          // 1. 查询数据库确认此激活码未被使用
          // 2. 记录激活码的使用状态
          // 3. 实现激活码的过期检查
          
          return jsonResponse({
            success: true,
            message: '激活码验证成功',
            data: {
              code: activationCode,
              payload: result.payload,
              timestamp: new Date().toISOString(),
              // 在这里添加您的业务逻辑结果
            }
          });
        } else {
          return jsonResponse({
            success: false,
            error: result.error || '激活码无效或被篡改',
            code: activationCode
          }, 400);
        }
      }

      // 健康检查API
      else if (path === '/health') {
        return jsonResponse({
          success: true,
          message: '激活码验证服务运行正常',
          timestamp: new Date().toISOString(),
          version: '1.0.0'
        });
      }

      // API文档
      else if (path === '/docs') {
        const docs = {
          title: '激活码验证API文档',
          version: '1.0.0',
          endpoints: {
            'GET /verify?code=CODE': '验证激活码（查询参数方式）',
            'POST /verify': '验证激活码（JSON或表单方式）',
            'GET /health': '健康检查',
            'GET /docs': '查看此文档'
          },
          examples: {
            'curl_get': `curl "${url.origin}/verify?code=YOUR-CODE-HERE"`,
            'curl_post': `curl -X POST "${url.origin}/verify" -H "Content-Type: application/json" -d '{"code":"YOUR-CODE-HERE"}'`,
            'javascript': `
fetch('${url.origin}/verify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ code: 'YOUR-CODE-HERE' })
})
.then(response => response.json())
.then(data => console.log(data));`
          }
        };

        return jsonResponse(docs);
      }

      // 404处理
      else {
        return jsonResponse({
          success: false,
          error: '未找到请求的端点',
          available_endpoints: ['/verify', '/health', '/docs']
        }, 404);
      }

    } catch (error) {
      console.error('Worker处理请求时发生错误:', error);
      return jsonResponse({
        success: false,
        error: '服务器内部错误',
        message: error.message
      }, 500);
    }
  },
};

// 🔧 部署说明：
// 1. 安装依赖：npm install bs58
// 2. 将Python脚本生成的公钥替换上面的PUBLIC_KEY_PEM常量
// 3. 部署到Cloudflare Worker
// 4. 测试API端点：
//    - GET  /verify?code=YOUR-CODE
//    - POST /verify (JSON: {"code": "YOUR-CODE"})
//    - GET  /health
//    - GET  /docs

// 📝 安全提醒：
// - 此脚本仅验证激活码的加密有效性
// - 您还需要实现数据库查询来检查激活码是否已被使用
// - 建议添加速率限制和其他安全措施
// - 在生产环境中考虑缓存公钥导入操作以提高性能