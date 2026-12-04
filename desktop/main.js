const { app, BrowserWindow, Menu, shell, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1300,
    height: 860,
    minWidth: 960,
    minHeight: 650,
    title: 'عبدالله الصارم الاستثمارية — تطبيق سطح المكتب',
    icon: path.join(__dirname, 'assets/icon.png'),
    backgroundColor: '#0b1422',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      spellcheck: false,
    },
    show: false,
  });

  // Load offline local application file
  const localAppPath = path.join(__dirname, 'app.html');
  if (fs.existsSync(localAppPath)) {
    mainWindow.loadFile(localAppPath);
  } else {
    mainWindow.loadURL('https://abdullahalsarem.net/app.html').catch(() => {
      mainWindow.loadFile(path.join(__dirname, 'index.html'));
    });
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.maximize();
  });

  // Open external links in user's default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  buildMenu();
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac
      ? [
          {
            label: 'عبدالله الصارم الاستثمارية',
            submenu: [
              { role: 'about', label: 'حول التطبيق' },
              { type: 'separator' },
              { role: 'hide', label: 'إخفاء' },
              { role: 'quit', label: 'إنهاء التطبيق' },
            ],
          },
        ]
      : []),
    {
      label: 'ملف (File)',
      submenu: [
        {
          label: 'طباعة كشف / سند (Print)',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            if (mainWindow) mainWindow.webContents.print();
          },
        },
        {
          label: 'حفظ كـ PDF (Save to PDF)',
          accelerator: 'CmdOrCtrl+S',
          click: async () => {
            if (!mainWindow) return;
            const { filePath } = await dialog.showSaveDialog(mainWindow, {
              title: 'حفظ المستند بصيغة PDF',
              defaultPath: `alsarem-document-${Date.now()}.pdf`,
              filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
            });
            if (filePath) {
              const data = await mainWindow.webContents.printToPDF({});
              fs.writeFileSync(filePath, data);
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: 'تم الحفظ',
                message: 'تم حفظ ملف PDF بنجاح في جهازك.',
              });
            }
          },
        },
        { type: 'separator' },
        {
          label: 'خروج (Exit)',
          accelerator: isMac ? 'Cmd+Q' : 'Alt+F4',
          click: () => app.quit(),
        },
      ],
    },
    {
      label: 'عرض (View)',
      submenu: [
        { label: 'تحديث الشاشة (Reload)', accelerator: 'CmdOrCtrl+R', role: 'reload' },
        { label: 'تكبير الشاشة (Full Screen)', accelerator: 'F11', role: 'togglefullscreen' },
        { type: 'separator' },
        { label: 'تكبير (Zoom In)', role: 'zoomIn' },
        { label: 'تصغير (Zoom Out)', role: 'zoomOut' },
        { label: 'الحجم الأصلي (Actual Size)', role: 'resetZoom' },
      ],
    },
    {
      label: 'مساعدة (Help)',
      submenu: [
        {
          label: 'الموقع الرسمي (Official Website)',
          click: () => shell.openExternal('https://abdullahalsarem.net'),
        },
        {
          label: 'سياسة الخصوصية (Privacy Policy)',
          click: () => shell.openExternal('https://abdullahalsarem.net/privacy.html'),
        },
        { type: 'separator' },
        {
          label: 'حول نظام الصارم الاستثماري',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'عبدالله الصارم الاستثمارية',
              message: 'نظام إدارة حسابات المستثمرين والعوائد — الإصدار 1.0.0 (سطح المكتب)',
              detail: 'تطبيق متكامل لاحتساب العوائد الشهرية بنسبة 40%–45% وقفل الأصول وسندات القبض والصرف.',
            });
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
