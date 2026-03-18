const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

class LovartAutoProcessor {
  constructor(configPath) {
    this.config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    this.browser = null;
    this.page = null;
    this.processingResults = [];
  }

  /**
   * 随机延迟 - 模拟人类操作
   */
  async randomDelay(min = 500, max = 2000) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    await this.page.waitForTimeout(delay);
  }

  /**
   * 随机滚动页面 - 模拟人类浏览
   */
  async randomScroll() {
    const scrollAmount = Math.floor(Math.random() * 300) - 150;
    await this.page.evaluate((amount) => {
      window.scrollBy(0, amount);
    }, scrollAmount);
    await this.randomDelay(200, 800);
  }

  /**
   * 随机鼠标移动 - 模拟人类鼠标行为
   */
  async randomMouseMove() {
    const x = Math.floor(Math.random() * 800) + 200;
    const y = Math.floor(Math.random() * 600) + 100;
    await this.page.mouse.move(x, y);
    await this.randomDelay(100, 500);
  }

  /**
   * 模拟人类打字 - 带随机延迟的逐字输入
   */
  async humanLikeType(selector, text) {
    const element = await this.page.$(selector);
    if (!element) return;
    
    // 先点击元素
    await element.click();
    await this.randomDelay(200, 500);
    
    // 清空现有内容
    await element.fill('');
    await this.randomDelay(300, 600);
    
    // 逐字输入，带随机延迟
    for (const char of text) {
      await element.type(char, { delay: Math.floor(Math.random() * 50) + 30 });
      // 偶尔停顿一下，模拟思考
      if (Math.random() > 0.9) {
        await this.randomDelay(200, 800);
      }
    }
  }

  /**
   * 模拟人类阅读停顿
   */
  async readingPause() {
    // 随机停顿 2-5 秒，模拟阅读时间
    const pauseTime = Math.floor(Math.random() * 3000) + 2000;
    await this.page.waitForTimeout(pauseTime);
  }

  /**
   * 随机查看页面不同区域
   */
  async randomPageExploration() {
    const actions = [
      async () => await this.randomScroll(),
      async () => await this.randomMouseMove(),
      async () => await this.readingPause(),
      async () => {
        // 偶尔点击空白处
        await this.page.mouse.click(
          Math.floor(Math.random() * 400) + 200,
          Math.floor(Math.random() * 300) + 150
        );
      }
    ];
    
    // 随机执行 1-3 个动作
    const numActions = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < numActions; i++) {
      const randomAction = actions[Math.floor(Math.random() * actions.length)];
      await randomAction();
    }
  }

  /**
   * 初始化浏览器
   */
  async initBrowser() {
    console.log('正在启动浏览器...');
    this.browser = await chromium.launch({
      headless: this.config.browser.headless,
      slowMo: this.config.browser.slowMo,
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process',
        '--disable-site-isolation-trials',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-gpu',
        '--disable-software-rasterizer',
        '--disable-features=TranslateUI',
        '--disable-ipc-flooding-protection'
      ]
    });
    
    const context = await this.browser.newContext({
      viewport: this.config.browser.viewport,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      locale: 'zh-CN',
      timezoneId: 'Asia/Shanghai',
      permissions: ['notifications'],
      bypassCSP: true,
      ignoreHTTPSErrors: true
    });
    
    // 如果有 cookies，设置 cookies
    if (this.config.lovart.cookies) {
      const cookies = this.parseCookies(this.config.lovart.cookies);
      await context.addCookies(cookies);
    }
    
    this.page = await context.newPage();
    
    // 注入反检测脚本
    await this.page.addInitScript(() => {
      // 覆盖 navigator.webdriver
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined
      });
      
      // 覆盖 chrome 属性
      Object.defineProperty(window, 'chrome', {
        get: () => ({
          runtime: {},
          loadTimes: () => ({}),
          csi: () => ({}),
          app: {}
        })
      });
      
      // 覆盖 permissions API
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications' 
          ? Promise.resolve({ state: Notification.permission })
          : originalQuery(parameters)
      );
      
      // 添加插件伪装
      Object.defineProperty(navigator, 'plugins', {
        get: () => [
          { name: 'Chrome PDF Plugin', filename: 'internal-pdf-viewer' },
          { name: 'Chrome PDF Viewer', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai' },
          { name: 'Native Client', filename: 'internal-nacl-plugin' }
        ]
      });
      
      // 添加语言伪装
      Object.defineProperty(navigator, 'languages', {
        get: () => ['zh-CN', 'zh', 'en']
      });
    });
    
    console.log('浏览器启动成功');
  }

  /**
   * 解析 cookies 字符串
   */
  parseCookies(cookiesStr) {
    try {
      // 尝试解析 JSON 格式的 cookies
      return JSON.parse(cookiesStr);
    } catch (e) {
      // 如果不是 JSON，尝试解析简单的 key=value 格式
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
   * 扫描目标目录下的所有分组文件夹
   */
  scanFolders() {
    const targetPath = path.join(this.config.baseDirectory, this.config.targetFolder);
    console.log(`扫描目录: ${targetPath}`);
    
    if (!fs.existsSync(targetPath)) {
      throw new Error(`目标目录不存在: ${targetPath}`);
    }

    const groups = [];
    const items = fs.readdirSync(targetPath, { withFileTypes: true });
    
    for (const item of items) {
      if (item.isDirectory() && item.name !== this.config.output.subFolderName) {
        const groupName = item.name;
        // 提取分类标识（最后一个字母）
        const category = groupName.slice(-1).toUpperCase();
        
        const groupPath = path.join(targetPath, groupName);
        const images = this.getImagesInFolder(groupPath);
        
        if (images.length > 0) {
          groups.push({
            name: groupName,
            category: category,
            path: groupPath,
            images: images,
            outputPath: path.join(groupPath, this.config.output.subFolderName)
          });
        }
      }
    }
    
    console.log(`找到 ${groups.length} 个分组文件夹`);
    return groups;
  }

  /**
   * 获取文件夹中的所有图片（包括子文件夹）
   */
  getImagesInFolder(folderPath, recursive = true) {
    const images = [];
    
    try {
      const items = fs.readdirSync(folderPath, { withFileTypes: true });
      
      for (const item of items) {
        const itemPath = path.join(folderPath, item.name);
        
        if (item.isFile()) {
          const ext = path.extname(item.name).toLowerCase();
          if (this.config.output.supportedImageExtensions.includes(ext)) {
            images.push(itemPath);
          }
        } else if (item.isDirectory() && recursive && item.name !== this.config.output.subFolderName) {
          // 递归获取子文件夹中的图片
          const subImages = this.getImagesInFolder(itemPath, recursive);
          images.push(...subImages);
        }
      }
    } catch (error) {
      console.warn(`读取文件夹失败: ${folderPath}`, error.message);
    }
    
    return images;
  }

  /**
   * 获取分类对应的提示词
   */
  getPromptForCategory(category) {
    const prompt = this.config.promptCategories[category];
    if (!prompt || prompt.startsWith('请在此处填写')) {
      console.warn(`警告: 分类 ${category} 的提示词未配置`);
      return null;
    }
    return prompt;
  }

  /**
   * 创建输出目录
   */
  ensureOutputDirectory(outputPath) {
    if (!fs.existsSync(outputPath)) {
      fs.mkdirSync(outputPath, { recursive: true });
      console.log(`创建输出目录: ${outputPath}`);
    }
  }

  /**
   * 访问 lovart.ai
   */
  async navigateToLovart() {
    console.log('正在访问 lovart.ai...');
    await this.page.goto(this.config.lovart.baseUrl, {
      waitUntil: 'networkidle',
      timeout: this.config.lovart.timeout
    });
    console.log('页面加载完成');
  }

  /**
   * 重命名项目
   */
  async renameProject(projectName) {
    console.log(`重命名项目为: ${projectName}`);
    
    try {
      // 等待页面完全渲染（随机时间）
      await this.randomDelay(2500, 4000);
      
      // 查找项目名称输入框
      let nameInput = null;
      
      // 方法1: 通过 ID 查找
      nameInput = await this.page.$('#LoTextInput');
      if (nameInput) console.log('通过 ID 找到输入框');
      
      // 方法2: 通过 class 查找
      if (!nameInput) {
        nameInput = await this.page.$('.lo-project-name-view input');
        if (nameInput) console.log('通过 class 找到输入框');
      }
      
      // 方法3: 查找包含 "Untitled" 或特定 placeholder 的输入框
      if (!nameInput) {
        const inputs = await this.page.$$('input');
        for (const input of inputs) {
          const value = await input.inputValue().catch(() => '');
          if (value === 'Untitled' || value === '未命名') {
            nameInput = input;
            console.log('通过 value 找到输入框');
            break;
          }
        }
      }
      
      if (nameInput) {
        console.log('找到项目名称输入框，开始重命名...');
        
        // 先关闭可能的遮罩层
        await this.page.keyboard.press('Escape');
        await this.randomDelay(600, 1200);
        
        // 模拟人类先查看项目名区域
        await this.randomMouseMove();
        await this.readingPause();
        
        // 点击输入框，模拟人类点击
        await nameInput.evaluate(el => el.click());
        await this.randomDelay(300, 700);
        
        // 使用 JavaScript 修改输入框的值（因为可能有 readonly 属性）
        await nameInput.evaluate((el, name) => {
          // 移除 readonly 属性
          el.removeAttribute('readonly');
          // 设置值
          el.value = name;
          // 触发 input 事件
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }, projectName);
        
        // 模拟人类检查输入的内容
        await this.readingPause();
        await this.randomDelay(400, 900);
        
        // 随机滚动一下
        await this.randomScroll();
        
        // 按回车确认
        await nameInput.press('Enter');
        await this.randomDelay(800, 1500);
        
        console.log('项目重命名成功');
      } else {
        console.log('未找到项目名称输入框，跳过重命名');
      }
    } catch (error) {
      console.error('重命名项目失败:', error.message);
    }
  }

  /**
   * 创建新项目
   */
  async createProject(projectName) {
    console.log(`创建项目: ${projectName}`);
    
    try {
      // 在首页查找并点击"新建项目"按钮
      console.log('查找"新建项目"按钮...');
      
      // 使用多种选择器尝试找到"新建项目"按钮
      const selectors = [
        'text=新建项目',
        '.home-link-with-bg',
        'div:has-text("新建项目")',
        'button:has-text("新建项目")'
      ];
      
      let newProjectBtn = null;
      for (const selector of selectors) {
        newProjectBtn = await this.page.$(selector);
        if (newProjectBtn) {
          console.log(`使用选择器 "${selector}" 找到"新建项目"按钮`);
          break;
        }
      }
      
      // 如果没找到，尝试查找包含"新建项目"文本的元素
      if (!newProjectBtn) {
        const allDivs = await this.page.$$('div');
        for (const div of allDivs) {
          const text = await div.textContent();
          if (text && text.trim() === '新建项目') {
            console.log('通过文本查找找到"新建项目"按钮');
            newProjectBtn = div;
            break;
          }
        }
      }
      
      if (newProjectBtn) {
        console.log('点击"新建项目"按钮...');
        await newProjectBtn.click();
        
        // 等待项目页面完全加载
        console.log('等待项目页面加载...');
        await this.randomDelay(7000, 10000);
        
        // 模拟人类浏览页面
        await this.randomPageExploration();
        await this.readingPause();
        
        // 等待关键元素出现，确保页面已渲染
        try {
          await this.page.waitForSelector('[data-testid="agent-message-input"], .lo-project-name-view', { timeout: 10000 });
          console.log('项目页面已加载');
        } catch (e) {
          console.log('等待页面元素超时，继续执行...');
        }
      } else {
        console.log('未找到"新建项目"按钮，尝试点击"立即设计"...');
        const designBtn = await this.page.$('button:has-text("立即设计"), button:has-text("开始体验")');
        if (designBtn) {
          await designBtn.click();
          await this.page.waitForTimeout(5000);
          console.log('已进入设计页面');
        }
      }
    } catch (error) {
      console.error('创建项目失败:', error.message);
      throw error;
    }
  }

  /**
   * 上传文件 - Lovart.ai 通过 CDP 协议直接设置文件
   */
  async uploadFiles(imagePaths) {
    console.log(`准备上传 ${imagePaths.length} 个文件...`);
    
    // 等待页面完全加载（随机时间）
    await this.randomDelay(2500, 4000);
    
    // 模拟人类浏览页面
    await this.randomPageExploration();
    
    try {
      // 方法1: 尝试找到并操作隐藏的文件输入框
      console.log('查找隐藏的文件输入框...');
      
      // 通过 JavaScript 在页面中查找或创建文件输入框
      const fileInputExists = await this.page.evaluate(() => {
        // 查找所有文件输入框
        const inputs = document.querySelectorAll('input[type="file"]');
        if (inputs.length > 0) {
          console.log(`找到 ${inputs.length} 个文件输入框`);
          return true;
        }
        return false;
      });
      
      if (fileInputExists) {
        console.log('找到文件输入框，直接设置文件...');
        const fileInput = await this.page.$('input[type="file"]');
        if (fileInput) {
          await fileInput.setInputFiles(imagePaths);
          await this.page.waitForTimeout(5000);
          console.log('文件已设置');
          return null;
        }
      }
      
      // 方法2: 尝试点击上传按钮并监听文件选择
      console.log('尝试点击上传按钮...');
      
      // 先关闭可能的遮罩层
      await this.page.keyboard.press('Escape');
      await this.randomDelay(800, 1500);
      
      // 设置文件选择监听
      const fileChooserPromise = this.page.waitForEvent('filechooser', { timeout: 10000 });
      
      // 尝试多种方式触发上传
      await this.page.evaluate(() => {
        // 方式1: 点击上传按钮
        const btn = document.querySelector('[data-testid="agent-attachment-button"]');
        if (btn) {
          btn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return;
        }
        
        // 方式2: 查找包含回形针图标的按钮
        const buttons = document.querySelectorAll('button');
        for (const btn of buttons) {
          const svg = btn.querySelector('svg');
          if (svg && svg.innerHTML.includes('M16')) {
            btn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            return;
          }
        }
      });
      
      // 等待文件选择对话框
      const fileChooser = await fileChooserPromise;
      console.log('文件选择对话框已打开');
      
      await fileChooser.setFiles(imagePaths);
      console.log('文件已设置');
      
      await this.page.waitForTimeout(5000);
      return null;
      
    } catch (error) {
      console.log(`上传失败: ${error.message}`);
      console.log('将在提示词中引用图片文件名');
      return imagePaths;
    }
  }

  /**
   * 输入提示词并生成
   */
  async inputPromptAndGenerate(prompt, imagePaths = null) {
    console.log('准备输入提示词...');
    
    try {
      // 等待输入框出现
      await this.page.waitForTimeout(2000);
      
      // 找到输入框
      const promptInput = await this.page.$('[data-testid="agent-message-input"]');
      
      if (!promptInput) {
        console.log('未找到输入框，尝试其他选择器...');
        // 尝试其他选择器
        const selectors = [
          '[contenteditable="true"]',
          'div[role="textbox"]',
          'textarea',
          'input[type="text"]'
        ];
        for (const selector of selectors) {
          const el = await this.page.$(selector);
          if (el) {
            console.log(`使用选择器 "${selector}" 找到输入框`);
            break;
          }
        }
      }
      
      if (promptInput) {
        // 构建最终提示词
        let finalPrompt = prompt;
        if (imagePaths && imagePaths.length > 0) {
          const imageList = imagePaths.map((p, i) => `图${i + 1}: ${path.basename(p)}`).join('\n');
          finalPrompt = `${prompt}\n\n参考图片文件:\n${imageList}\n\n请根据以上图片文件生成。`;
        }
        
        // 先关闭可能的遮罩层
        await this.page.keyboard.press('Escape');
        await this.randomDelay(800, 1500);
        
        console.log('输入提示词内容...');
        // 直接填充内容（复制粘贴方式）
        await promptInput.fill(finalPrompt);
        
        await this.randomDelay(500, 1000);
        console.log('提示词已输入');
        
        // 随机滚动一下，模拟人类行为
        await this.randomScroll();
        
        // 按回车发送
        console.log('发送提示词...');
        await this.page.keyboard.press('Enter');
        console.log('已发送，等待生成...');
        
        // 等待生成完成（随机时间）
        const waitTime = Math.floor(Math.random() * 20000) + 85000; // 85-105秒
        console.log(`等待AI生成图片（约${Math.round(waitTime/1000)}秒）...`);
        await this.page.waitForTimeout(waitTime);
      } else {
        console.log('未找到输入框，无法输入提示词');
        throw new Error('未找到输入框');
      }
    } catch (error) {
      console.error('生成失败:', error.message);
      throw error;
    }
  }

  /**
   * 下载生成的图片
   */
  async downloadGeneratedImages(outputPath) {
    console.log('下载生成的图片...');
    
    try {
      // 等待更长时间让图片生成
      console.log('等待图片生成完成...');
      await this.page.waitForTimeout(60000);
      
      // 查找生成的图片元素（从 canvas 和 right-panel 中查找）
      const selectors = [
        '[data-shape-type="c-image"] img',  // canvas 中的图片
        '.right-panel img',                  // 右侧面板中的图片
        '.tl-html-layer img',               // tldraw 画布中的图片
        'img[src*="a.lovart.ai/artifacts/agent"]',  // 生成的图片URL
        'img[src*="lovart"]',
        'img[src*="ai"]'
      ];
      
      let generatedImages = [];
      for (const selector of selectors) {
        generatedImages = await this.page.$$(selector);
        if (generatedImages.length > 0) {
          console.log(`使用选择器 "${selector}" 找到 ${generatedImages.length} 个图片`);
          break;
        }
      }
      
      if (generatedImages.length === 0) {
        console.log('未找到生成的图片，尝试截图保存...');
        // 截图保存页面
        const screenshotPath = path.join(outputPath, `screenshot_${Date.now()}.png`);
        await this.page.screenshot({ path: screenshotPath, fullPage: true });
        console.log(`已保存页面截图: ${screenshotPath}`);
        return;
      }
      
      let downloadCount = 0;
      for (let i = 0; i < generatedImages.length; i++) {
        try {
          const img = generatedImages[i];
          const src = await img.getAttribute('src');
          
          if (src && (src.startsWith('http') || src.startsWith('data:'))) {
            const fileName = `generated_${Date.now()}_${i + 1}.png`;
            const filePath = path.join(outputPath, fileName);
            
            // 使用 fetch 下载图片
            const imageData = await this.page.evaluate(async (url) => {
              try {
                const response = await fetch(url);
                const blob = await response.blob();
                const reader = new FileReader();
                return new Promise((resolve) => {
                  reader.onloadend = () => resolve(reader.result);
                  reader.readAsDataURL(blob);
                });
              } catch (e) {
                return null;
              }
            }, src);
            
            if (imageData) {
              // 保存图片
              const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
              fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
              console.log(`✓ 下载图片: ${fileName}`);
              downloadCount++;
            }
          }
        } catch (err) {
          console.warn(`下载第 ${i + 1} 张图片失败:`, err.message);
        }
      }
      
      console.log(`成功下载 ${downloadCount} 张图片到: ${outputPath}`);
    } catch (error) {
      console.error('下载图片失败:', error.message);
      throw error;
    }
  }

  /**
   * 处理单个分组
   */
  async processGroup(group) {
    console.log(`\n========== 处理分组: ${group.name} ==========`);
    console.log(`分类: ${group.category}`);
    console.log(`图片数量: ${group.images.length}`);
    
    // 获取提示词
    const prompt = this.getPromptForCategory(group.category);
    if (!prompt) {
      console.error(`跳过分组 ${group.name}: 提示词未配置`);
      return { success: false, reason: '提示词未配置' };
    }
    
    // 创建输出目录
    this.ensureOutputDirectory(group.outputPath);
    
    let attempts = 0;
    const maxAttempts = this.config.lovart.retryAttempts;
    
    while (attempts < maxAttempts) {
      attempts++;
      console.log(`尝试 ${attempts}/${maxAttempts}`);
      
      try {
        // 访问网站
        await this.navigateToLovart();
        
        // 创建项目
        await this.createProject(this.config.targetFolder);
        
        // 上传文件（如果支持）
        const uploadedImages = await this.uploadFiles(group.images);
        
        // 上传完成后重命名项目（总目录名-子文件名）
        // 使用 targetFolder 作为总目录名，因为 baseDirectory 只是父目录
        const projectName = `${this.config.targetFolder}-${group.name}`;
        await this.renameProject(projectName);
        
        // 输入提示词并生成
        await this.inputPromptAndGenerate(prompt, uploadedImages);
        
        // 下载生成的图片
        await this.downloadGeneratedImages(group.outputPath);
        
        console.log(`分组 ${group.name} 处理成功`);
        return { success: true };
        
      } catch (error) {
        console.error(`尝试 ${attempts} 失败:`, error.message);
        
        if (attempts < maxAttempts) {
          console.log(`等待 ${this.config.lovart.retryDelay}ms 后重试...`);
          await this.page.waitForTimeout(this.config.lovart.retryDelay);
        } else {
          console.error(`分组 ${group.name} 处理失败，跳过`);
          return { success: false, reason: error.message };
        }
      }
    }
  }

  /**
   * 运行处理流程
   */
  async run() {
    console.log('========== Lovart.ai 自动化处理开始 ==========');
    console.log(`目标目录: ${this.config.baseDirectory}\\${this.config.targetFolder}`);
    
    try {
      // 初始化浏览器
      await this.initBrowser();
      
      // 扫描分组文件夹
      const groups = this.scanFolders();
      
      if (groups.length === 0) {
        console.log('没有找到需要处理的分组文件夹');
        return;
      }
      
      // 处理每个分组
      for (const group of groups) {
        const result = await this.processGroup(group);
        this.processingResults.push({
          group: group.name,
          ...result
        });
        
        // 分组之间添加延迟
        await this.page.waitForTimeout(3000);
      }
      
      // 输出处理结果
      this.printResults();
      
    } catch (error) {
      console.error('处理过程出错:', error);
    } finally {
      // 关闭浏览器
      if (this.browser) {
        await this.browser.close();
        console.log('\n浏览器已关闭');
      }
    }
    
    console.log('========== Lovart.ai 自动化处理结束 ==========');
  }

  /**
   * 输出处理结果
   */
  printResults() {
    console.log('\n========== 处理结果汇总 ==========');
    let successCount = 0;
    let failCount = 0;
    
    for (const result of this.processingResults) {
      const status = result.success ? '✓ 成功' : '✗ 失败';
      console.log(`${status}: ${result.group}`);
      if (!result.success && result.reason) {
        console.log(`  原因: ${result.reason}`);
      }
      
      if (result.success) successCount++;
      else failCount++;
    }
    
    console.log(`\n总计: ${this.processingResults.length} 个分组`);
    console.log(`成功: ${successCount} 个`);
    console.log(`失败: ${failCount} 个`);
  }
}

// 主函数
async function main() {
  const configPath = process.argv[2] || path.join(__dirname, 'config.json');
  
  if (!fs.existsSync(configPath)) {
    console.error(`配置文件不存在: ${configPath}`);
    process.exit(1);
  }
  
  const processor = new LovartAutoProcessor(configPath);
  await processor.run();
}

// 如果直接运行此文件
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { LovartAutoProcessor };
