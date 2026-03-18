const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

/**
 * Lovart.ai 页面元素探测器
 * 用于自动探测页面上的关键元素选择器
 */
class LovartInspector {
  constructor(configPath) {
    this.config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    this.browser = null;
    this.page = null;
    this.selectors = {};
  }

  async init() {
    console.log('启动浏览器...');
    this.browser = await chromium.launch({
      headless: false,
      slowMo: 100
    });
    
    const context = await this.browser.newContext({
      viewport: { width: 1920, height: 1080 }
    });
    
    if (this.config.lovart.cookies) {
      const cookies = this.parseCookies(this.config.lovart.cookies);
      await context.addCookies(cookies);
    }
    
    this.page = await context.newPage();
  }

  parseCookies(cookiesStr) {
    try {
      return JSON.parse(cookiesStr);
    } catch (e) {
      const cookies = [];
      const pairs = cookiesStr.split(';');
      for (const pair of pairs) {
        const [name, value] = pair.trim().split('=');
        if (name && value) {
          cookies.push({
            name: name.trim(),
            value: value.trim(),
            domain: 'lovart.ai',
            path: '/'
          });
        }
      }
      return cookies;
    }
  }

  /**
   * 通过多种策略查找元素
   */
  async findElement(strategies, description) {
    console.log(`\n正在查找: ${description}`);
    
    for (const strategy of strategies) {
      try {
        let element;
        
        if (strategy.type === 'text') {
          // 通过文本内容查找
          element = await this.page.$(`text=${strategy.value}`);
        } else if (strategy.type === 'selector') {
          // 通过 CSS 选择器查找
          element = await this.page.$(strategy.value);
        } else if (strategy.type === 'placeholder') {
          // 通过 placeholder 查找
          element = await this.page.$(`[placeholder*="${strategy.value}"]`);
        } else if (strategy.type === 'role') {
          // 通过 ARIA role 查找
          element = await this.page.$(`[role="${strategy.value}"]`);
        }
        
        if (element) {
          const tagName = await element.evaluate(el => el.tagName.toLowerCase());
          const className = await element.evaluate(el => el.className);
          const id = await element.evaluate(el => el.id);
          const text = await element.textContent();
          
          console.log(`✓ 找到元素: ${strategy.type}="${strategy.value}"`);
          console.log(`  标签: ${tagName}`);
          console.log(`  ID: ${id || '无'}`);
          console.log(`  Class: ${className ? className.substring(0, 100) : '无'}`);
          console.log(`  文本: ${text ? text.trim().substring(0, 50) : '无'}`);
          
          return {
            element,
            strategy,
            info: { tagName, className, id, text: text ? text.trim() : '' }
          };
        }
      } catch (e) {
        // 继续尝试下一个策略
      }
    }
    
    console.log(`✗ 未找到: ${description}`);
    return null;
  }

  /**
   * 探测首页元素
   */
  async inspectHomePage() {
    console.log('\n========== 探测首页元素 ==========');
    await this.page.goto('https://www.lovart.ai/zh/', {
      waitUntil: 'networkidle',
      timeout: 60000
    });
    
    await this.page.waitForTimeout(3000);
    
    // 查找新建项目按钮
    const newProjectBtn = await this.findElement([
      { type: 'text', value: '新建项目' },
      { type: 'text', value: 'New Project' },
      { type: 'text', value: '创建' },
      { type: 'text', value: 'Create' },
      { type: 'selector', value: 'button[class*="new"]' },
      { type: 'selector', value: '[class*="create"]' },
      { type: 'selector', value: '[class*="new-project"]' }
    ], '新建项目按钮');
    
    if (newProjectBtn) {
      this.selectors.newProjectBtn = this.generateSelector(newProjectBtn);
    }
    
    // 查找项目卡片
    const projectCards = await this.findElement([
      { type: 'selector', value: '[class*="project-card"]' },
      { type: 'selector', value: '[class*="project-item"]' },
      { type: 'selector', value: 'a[href*="project"]' }
    ], '项目卡片');
    
    if (projectCards) {
      this.selectors.projectCard = this.generateSelector(projectCards);
    }
    
    return this.selectors;
  }

  /**
   * 探测项目页面元素
   */
  async inspectProjectPage() {
    console.log('\n========== 探测项目页面元素 ==========');
    
    // 等待页面加载
    await this.page.waitForTimeout(3000);
    
    // 查找上传按钮/区域
    const uploadArea = await this.findElement([
      { type: 'text', value: '上传' },
      { type: 'text', value: 'Upload' },
      { type: 'selector', value: 'input[type="file"]' },
      { type: 'selector', value: '[class*="upload"]' },
      { type: 'selector', value: '[class*="dropzone"]' },
      { type: 'selector', value: '[class*="file-input"]' }
    ], '上传区域');
    
    if (uploadArea) {
      this.selectors.uploadArea = this.generateSelector(uploadArea);
    }
    
    // 查找提示词输入框
    const promptInput = await this.findElement([
      { type: 'selector', value: 'textarea' },
      { type: 'placeholder', value: '提示词' },
      { type: 'placeholder', value: 'prompt' },
      { type: 'placeholder', value: '描述' },
      { type: 'placeholder', value: 'describe' },
      { type: 'selector', value: '[class*="prompt"]' },
      { type: 'selector', value: '[class*="input"]' }
    ], '提示词输入框');
    
    if (promptInput) {
      this.selectors.promptInput = this.generateSelector(promptInput);
    }
    
    // 查找生成按钮
    const generateBtn = await this.findElement([
      { type: 'text', value: '生成' },
      { type: 'text', value: 'Generate' },
      { type: 'text', value: '创建' },
      { type: 'text', value: 'Create' },
      { type: 'selector', value: 'button[class*="generate"]' },
      { type: 'selector', value: 'button[type="submit"]' },
      { type: 'selector', value: '[class*="submit"]' }
    ], '生成按钮');
    
    if (generateBtn) {
      this.selectors.generateBtn = this.generateSelector(generateBtn);
    }
    
    // 查找图片元素
    const imageElement = await this.findElement([
      { type: 'selector', value: 'img[class*="result"]' },
      { type: 'selector', value: 'img[class*="generated"]' },
      { type: 'selector', value: 'img[class*="output"]' },
      { type: 'selector', value: '[class*="image-container"] img' },
      { type: 'selector', value: '[class*="gallery"] img' }
    ], '生成图片');
    
    if (imageElement) {
      this.selectors.generatedImage = this.generateSelector(imageElement);
    }
    
    // 查找下载按钮
    const downloadBtn = await this.findElement([
      { type: 'text', value: '下载' },
      { type: 'text', value: 'Download' },
      { type: 'text', value: '保存' },
      { type: 'text', value: 'Save' },
      { type: 'selector', value: 'button[class*="download"]' },
      { type: 'selector', value: '[class*="download"]' },
      { type: 'selector', value: 'a[download]' }
    ], '下载按钮');
    
    if (downloadBtn) {
      this.selectors.downloadBtn = this.generateSelector(downloadBtn);
    }
    
    return this.selectors;
  }

  /**
   * 生成最优选择器
   */
  generateSelector(found) {
    const { info, strategy } = found;
    const selectors = [];
    
    // 优先使用 ID
    if (info.id) {
      selectors.push(`#${info.id}`);
    }
    
    // 使用 data-testid 或类似属性
    if (strategy.type === 'selector' && strategy.value.includes('[')) {
      selectors.push(strategy.value);
    }
    
    // 使用 class（简化）
    if (info.className) {
      const classes = info.className.split(' ').filter(c => c && !c.includes(':'));
      if (classes.length > 0) {
        // 使用前两个 class
        const classSelector = classes.slice(0, 2).join('.');
        selectors.push(`${info.tagName}.${classSelector}`);
      }
    }
    
    // 使用文本内容
    if (strategy.type === 'text') {
      selectors.push(`text=${strategy.value}`);
    }
    
    return {
      primary: selectors[0] || strategy.value,
      alternatives: selectors.slice(1),
      fullInfo: info
    };
  }

  /**
   * 保存选择器配置
   */
  saveSelectors() {
    const outputPath = path.join(__dirname, 'selectors.json');
    fs.writeFileSync(outputPath, JSON.stringify(this.selectors, null, 2));
    console.log(`\n选择器已保存到: ${outputPath}`);
  }

  /**
   * 打印选择器报告
   */
  printReport() {
    console.log('\n========== 探测结果报告 ==========');
    console.log(JSON.stringify(this.selectors, null, 2));
    
    console.log('\n========== 推荐选择器代码 ==========');
    
    if (this.selectors.newProjectBtn) {
      console.log(`\n// 新建项目按钮`);
      console.log(`const newProjectBtn = await page.$('${this.selectors.newProjectBtn.primary}');`);
    }
    
    if (this.selectors.uploadArea) {
      console.log(`\n// 上传区域`);
      console.log(`const uploadArea = await page.$('${this.selectors.uploadArea.primary}');`);
    }
    
    if (this.selectors.promptInput) {
      console.log(`\n// 提示词输入框`);
      console.log(`const promptInput = await page.$('${this.selectors.promptInput.primary}');`);
    }
    
    if (this.selectors.generateBtn) {
      console.log(`\n// 生成按钮`);
      console.log(`const generateBtn = await page.$('${this.selectors.generateBtn.primary}');`);
    }
    
    if (this.selectors.generatedImage) {
      console.log(`\n// 生成图片`);
      console.log(`const generatedImages = await page.$$('${this.selectors.generatedImage.primary}');`);
    }
    
    if (this.selectors.downloadBtn) {
      console.log(`\n// 下载按钮`);
      console.log(`const downloadBtn = await page.$('${this.selectors.downloadBtn.primary}');`);
    }
  }

  /**
   * 运行探测
   */
  async run() {
    try {
      await this.init();
      
      // 探测首页
      await this.inspectHomePage();
      
      console.log('\n请手动点击"新建项目"或进入一个项目，然后按回车继续探测项目页面...');
      await this.waitForEnter();
      
      // 探测项目页面
      await this.inspectProjectPage();
      
      // 输出报告
      this.printReport();
      this.saveSelectors();
      
    } catch (error) {
      console.error('探测过程出错:', error);
    } finally {
      if (this.browser) {
        console.log('\n按回车关闭浏览器...');
        await this.waitForEnter();
        await this.browser.close();
      }
    }
  }

  waitForEnter() {
    return new Promise(resolve => {
      process.stdin.once('data', () => resolve());
    });
  }
}

// 主函数
async function main() {
  const configPath = process.argv[2] || path.join(__dirname, 'config.json');
  
  if (!fs.existsSync(configPath)) {
    console.error(`配置文件不存在: ${configPath}`);
    process.exit(1);
  }
  
  const inspector = new LovartInspector(configPath);
  await inspector.run();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { LovartInspector };
