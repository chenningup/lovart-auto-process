const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function inspect() {
  console.log('=== Lovart.ai 页面元素探测器 ===\n');
  
  // 读取配置
  const configPath = path.join(__dirname, 'config.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  
  console.log('正在启动浏览器...');
  const browser = await chromium.launch({
    headless: false,
    slowMo: 100
  });
  
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    ignoreHTTPSErrors: true
  });
  
  // 添加 cookies
  if (config.lovart.cookies) {
    try {
      const cookies = JSON.parse(config.lovart.cookies);
      await context.addCookies(cookies);
    } catch (e) {
      // 简单解析
      const cookies = [];
      config.lovart.cookies.split(';').forEach(pair => {
        const [name, value] = pair.trim().split('=');
        if (name && value) {
          cookies.push({ name: name.trim(), value: value.trim(), domain: 'lovart.ai', path: '/' });
        }
      });
      if (cookies.length > 0) {
        await context.addCookies(cookies);
      }
    }
  }
  
  const page = await context.newPage();
  
  // 访问首页
  console.log('正在访问 lovart.ai...');
  await page.goto('https://www.lovart.ai/zh/', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  
  console.log('\n=== 首页已加载 ===');
  console.log('正在查找"新建项目"按钮...');
  
  // 查找所有按钮
  const homeButtons = await page.$$('button');
  console.log(`找到 ${homeButtons.length} 个按钮`);
  
  // 查找包含"新建"、"项目"、"New"、"Project"的按钮
  let newProjectBtn = null;
  for (const btn of homeButtons) {
    const text = await btn.textContent();
    if (text && (text.includes('新建') || text.includes('项目') || text.includes('New') || text.includes('Project') || text.includes('创建') || text.includes('Create'))) {
      console.log(`找到按钮: "${text.trim()}"`);
      newProjectBtn = btn;
      break;
    }
  }
  
  if (newProjectBtn) {
    console.log('正在点击"新建项目"按钮...');
    await newProjectBtn.click();
    await page.waitForTimeout(3000);
  } else {
    console.log('未自动找到"新建项目"按钮，请手动点击后按回车...');
    await waitForEnter();
  }
  
  // 探测首页元素
  console.log('\n=== 探测首页元素 ===');
  
  // 查找包含"新建"、"创建"、"New"、"Create"的按钮
  const buttons = await page.$$('button');
  console.log(`\n找到 ${buttons.length} 个按钮:`);
  for (let i = 0; i < Math.min(buttons.length, 10); i++) {
    const btn = buttons[i];
    const text = await btn.textContent();
    const className = await btn.evaluate(el => el.className);
    console.log(`  [${i}] 文本: "${text?.trim() || '无'}" | Class: ${className?.substring(0, 50) || '无'}`);
  }
  
  // 查找链接
  const links = await page.$$('a');
  console.log(`\n找到 ${links.length} 个链接，前5个:`);
  for (let i = 0; i < Math.min(links.length, 5); i++) {
    const link = links[i];
    const text = await link.textContent();
    const href = await link.getAttribute('href');
    console.log(`  [${i}] 文本: "${text?.trim().substring(0, 30) || '无'}" | Href: ${href || '无'}`);
  }
  
  // 查找"新建项目"按钮
  console.log('\n=== 查找新建项目按钮 ===');
  const newProjectBtns = [];
  for (let i = 0; i < buttons.length; i++) {
    const btn = buttons[i];
    const text = await btn.textContent();
    if (text && (text.includes('新建') || text.includes('项目') || text.includes('New') || text.includes('Project') || text.includes('创建') || text.includes('Create'))) {
      const className = await btn.evaluate(el => el.className);
      newProjectBtns.push({ index: i, text: text.trim(), className });
      console.log(`  找到: [${i}] "${text.trim()}" | Class: ${className?.substring(0, 50) || '无'}`);
    }
  }
  
  if (newProjectBtns.length > 0) {
    console.log(`\n找到 ${newProjectBtns.length} 个可能的"新建项目"按钮`);
    // 自动点击第一个
    const btnToClick = buttons[newProjectBtns[0].index];
    console.log(`正在自动点击: "${newProjectBtns[0].text}"`);
    await btnToClick.click();
    await page.waitForTimeout(3000);
  } else {
    console.log('\n未找到"新建项目"按钮，请手动点击，然后按回车键继续...');
    await waitForEnter();
  }
  
  // 等待页面加载
  await page.waitForTimeout(3000);
  
  console.log('\n=== 探测项目页面元素 ===');
  
  // 等待页面完全加载
  await page.waitForTimeout(3000);
  
  // 查找输入框
  const inputs = await page.$$('input, textarea');
  console.log(`\n找到 ${inputs.length} 个输入框/文本域:`);
  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i];
    const tagName = await input.evaluate(el => el.tagName.toLowerCase());
    const type = await input.getAttribute('type');
    const placeholder = await input.getAttribute('placeholder');
    const className = await input.evaluate(el => el.className);
    console.log(`  [${i}] 标签: ${tagName} | Type: ${type || '无'} | Placeholder: ${placeholder?.substring(0, 30) || '无'} | Class: ${className?.substring(0, 40) || '无'}`);
  }
  
  // 查找文件上传输入框
  const fileInputs = await page.$$('input[type="file"]');
  console.log(`\n找到 ${fileInputs.length} 个文件上传输入框`);
  
  // 查找所有按钮
  const allButtons = await page.$$('button');
  console.log(`\n找到 ${allButtons.length} 个按钮，显示文本内容:`);
  for (let i = 0; i < allButtons.length; i++) {
    const btn = allButtons[i];
    const text = await btn.textContent();
    if (text && text.trim()) {
      const className = await btn.evaluate(el => el.className);
      console.log(`  [${i}] "${text.trim().substring(0, 40)}" | Class: ${className?.substring(0, 50) || '无'}`);
    }
  }
  
  // 查找可能的上传区域（通过 class 名）
  console.log('\n=== 查找上传相关元素 ===');
  const uploadSelectors = ['[class*="upload"]', '[class*="file"]', '[class*="image"]', '[class*="attachment"]', 'svg', '[role="button"]'];
  for (const selector of uploadSelectors) {
    const elements = await page.$$(selector);
    if (elements.length > 0) {
      console.log(`  选择器 "${selector}" 找到 ${elements.length} 个元素`);
    }
  }
  
  // 查找图片
  const images = await page.$$('img');
  console.log(`\n找到 ${images.length} 个图片元素`);
  
  // 尝试点击输入框，看是否会弹出上传选项
  console.log('\n=== 尝试点击输入框查看上传功能 ===');
  const textarea = await page.$('input[class*="cursor-text"], textarea');
  if (textarea) {
    await textarea.click();
    await page.waitForTimeout(2000);
    
    // 再次查找文件上传输入框
    const fileInputsAfterClick = await page.$$('input[type="file"]');
    console.log(`点击后找到 ${fileInputsAfterClick.length} 个文件上传输入框`);
    
    // 查找新出现的按钮
    const newButtons = await page.$$('button');
    console.log(`点击后找到 ${newButtons.length} 个按钮`);
    
    // 显示所有按钮的完整文本
    console.log('\n点击后的所有按钮:');
    for (let i = 0; i < newButtons.length; i++) {
      const btn = newButtons[i];
      const text = await btn.textContent();
      const className = await btn.evaluate(el => el.className);
      console.log(`  [${i}] "${text?.trim() || '无'}" | Class: ${className?.substring(0, 60) || '无'}`);
    }
  }
  
  // 查找上传相关的图标按钮
  console.log('\n=== 查找上传图标按钮 ===');
  const allElements = await page.$$('*');
  for (let i = 0; i < Math.min(allElements.length, 100); i++) {
    const el = allElements[i];
    const className = await el.evaluate(el => el.className).catch(() => '');
    const tagName = await el.evaluate(el => el.tagName.toLowerCase()).catch(() => '');
    if (className && (className.includes('upload') || className.includes('attach') || className.includes('image') || className.includes('file'))) {
      const text = await el.textContent().catch(() => '');
      console.log(`  ${tagName}: class="${className.substring(0, 50)}" | text="${text?.trim().substring(0, 30) || '无'}"`);
    }
  }
  
  console.log('\n=== 探测完成 ===');
  console.log('请查看上面的输出，找到对应元素的选择器');
  console.log('按回车键关闭浏览器...');
  await waitForEnter();
  
  await browser.close();
  console.log('浏览器已关闭');
}

function waitForEnter() {
  return new Promise(resolve => {
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.once('data', () => {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      resolve();
    });
  });
}

inspect().catch(err => {
  console.error('错误:', err);
  process.exit(1);
});
