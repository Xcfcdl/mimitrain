/**
 * 缓存刷新测试工具
 * 用于验证缓存刷新机制是否正常工作
 */

import { useSeriesStore } from '@/store/seriesStore';
import { refreshAppCache, refreshAfterUpload } from '@/lib/cache-refresh';

export interface CacheTestResult {
  testName: string;
  passed: boolean;
  message: string;
  duration?: number;
}

/**
 * 测试缓存刷新功能
 */
export async function testCacheRefresh(): Promise<CacheTestResult[]> {
  const results: CacheTestResult[] = [];

  try {
    // 测试1: 检查系列Store是否可访问
    console.log('🧪 测试1: 检查系列Store访问...');
    const startTime = Date.now();

    try {
      const store = useSeriesStore.getState();
      if (store && typeof store.invalidateAllMaterials === 'function') {
        results.push({
          testName: '系列Store访问',
          passed: true,
          message: '✅ 系列Store访问正常',
          duration: Date.now() - startTime
        });
      } else {
        results.push({
          testName: '系列Store访问',
          passed: false,
          message: '❌ 系列Store访问失败：缺少必要方法',
          duration: Date.now() - startTime
        });
      }
    } catch (error) {
      results.push({
        testName: '系列Store访问',
        passed: false,
        message: `❌ 系列Store访问异常: ${error}`,
        duration: Date.now() - startTime
      });
    }

    // 测试2: 测试缓存失效功能
    console.log('🧪 测试2: 测试缓存失效功能...');
    const test2Start = Date.now();

    try {
      const store = useSeriesStore.getState();
      const originalMaterialsMap = store.materialsMap;

      // 调用缓存失效
      store.invalidateAllMaterials();

      // 验证缓存是否已清空
      if (Object.keys(store.materialsMap).length === 0) {
        results.push({
          testName: '缓存失效功能',
          passed: true,
          message: '✅ 缓存失效功能正常',
          duration: Date.now() - test2Start
        });
      } else {
        results.push({
          testName: '缓存失效功能',
          passed: false,
          message: '❌ 缓存失效功能异常：缓存未清空',
          duration: Date.now() - test2Start
        });
      }
    } catch (error) {
      results.push({
        testName: '缓存失效功能',
        passed: false,
        message: `❌ 缓存失效功能异常: ${error}`,
        duration: Date.now() - test2Start
      });
    }

    // 测试3: 测试refreshAppCache函数
    console.log('🧪 测试3: 测试refreshAppCache函数...');
    const test3Start = Date.now();

    try {
      await refreshAppCache({ refreshAll: true });
      results.push({
        testName: 'refreshAppCache函数',
        passed: true,
        message: '✅ refreshAppCache函数执行正常',
        duration: Date.now() - test3Start
      });
    } catch (error) {
      results.push({
        testName: 'refreshAppCache函数',
        passed: false,
        message: `❌ refreshAppCache函数异常: ${error}`,
        duration: Date.now() - test3Start
      });
    }

    // 测试4: 测试refreshAfterUpload函数
    console.log('🧪 测试4: 测试refreshAfterUpload函数...');
    const test4Start = Date.now();

    try {
      await refreshAfterUpload('audio', { files: [] });
      results.push({
        testName: 'refreshAfterUpload函数',
        passed: true,
        message: '✅ refreshAfterUpload函数执行正常',
        duration: Date.now() - test4Start
      });
    } catch (error) {
      results.push({
        testName: 'refreshAfterUpload函数',
        passed: false,
        message: `❌ refreshAfterUpload函数异常: ${error}`,
        duration: Date.now() - test4Start
      });
    }

    // 测试5: 测试Store的异步方法
    console.log('🧪 测试5: 测试Store异步方法...');
    const test5Start = Date.now();

    try {
      const store = useSeriesStore.getState();

      // 测试异步方法是否存在
      const hasAsyncMethods = [
        'fetchSeries',
        'fetchCurrentSeries',
        'fetchSeriesMaterials',
        'setCurrentSeries'
      ].every(method => typeof store[method as keyof typeof store] === 'function');

      if (hasAsyncMethods) {
        results.push({
          testName: 'Store异步方法',
          passed: true,
          message: '✅ Store异步方法检查通过',
          duration: Date.now() - test5Start
        });
      } else {
        results.push({
          testName: 'Store异步方法',
          passed: false,
          message: '❌ Store缺少部分异步方法',
          duration: Date.now() - test5Start
        });
      }
    } catch (error) {
      results.push({
        testName: 'Store异步方法',
        passed: false,
        message: `❌ Store异步方法检查异常: ${error}`,
        duration: Date.now() - test5Start
      });
    }

  } catch (error) {
    results.push({
      testName: '测试框架',
      passed: false,
      message: `❌ 测试框架异常: ${error}`
    });
  }

  return results;
}

/**
 * 运行测试并输出结果
 */
export async function runCacheRefreshTests() {
  console.log('🚀 开始运行缓存刷新测试...\n');

  const results = await testCacheRefresh();

  console.log('\n📊 测试结果汇总:');
  console.log('=' .repeat(60));

  let passedCount = 0;
  let failedCount = 0;

  results.forEach(result => {
    const status = result.passed ? '✅' : '❌';
    const duration = result.duration ? ` (${result.duration}ms)` : '';
    console.log(`${status} ${result.testName}: ${result.message}${duration}`);

    if (result.passed) {
      passedCount++;
    } else {
      failedCount++;
    }
  });

  console.log('=' .repeat(60));
  console.log(`📈 总计: ${passedCount} 通过, ${failedCount} 失败`);

  if (failedCount === 0) {
    console.log('🎉 所有测试通过！缓存刷新机制工作正常。');
  } else {
    console.log('⚠️  部分测试失败，请检查相关功能。');
  }

  return {
    passed: passedCount,
    failed: failedCount,
    total: results.length,
    results
  };
}

// 如果在浏览器环境中运行，添加到window对象以便调试
if (typeof window !== 'undefined') {
  (window as any).testCacheRefresh = runCacheRefreshTests;
}