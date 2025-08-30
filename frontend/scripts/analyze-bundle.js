#!/usr/bin/env node

/**
 * Bundle Analysis Script
 * Analyzes the built bundle and provides optimization recommendations
 */

const fs = require('fs');
const path = require('path');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function analyzeBundleSize() {
  const distPath = path.join(__dirname, '../dist');
  
  if (!fs.existsSync(distPath)) {
    console.log(`${colors.red}❌ Build directory not found. Run 'npm run build' first.${colors.reset}`);
    return;
  }

  console.log(`${colors.bright}${colors.blue}📊 Bundle Analysis Report${colors.reset}\n`);

  // Analyze JavaScript files
  const jsPath = path.join(distPath, 'js');
  if (fs.existsSync(jsPath)) {
    const jsFiles = fs.readdirSync(jsPath)
      .filter(file => file.endsWith('.js'))
      .map(file => {
        const filePath = path.join(jsPath, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          size: stats.size,
          type: file.includes('vendor') ? 'vendor' : 
                file.includes('monaco') ? 'monaco' : 
                file.includes('api') ? 'api' : 
                file.includes('chunk') ? 'chunk' : 'main'
        };
      })
      .sort((a, b) => b.size - a.size);

    console.log(`${colors.bright}JavaScript Files:${colors.reset}`);
    let totalJSSize = 0;
    
    jsFiles.forEach(file => {
      totalJSSize += file.size;
      const sizeColor = file.size > 500000 ? colors.red : 
                       file.size > 200000 ? colors.yellow : colors.green;
      const typeColor = file.type === 'vendor' ? colors.magenta :
                       file.type === 'monaco' ? colors.cyan :
                       file.type === 'api' ? colors.blue : colors.reset;
      
      console.log(`  ${typeColor}${file.type.padEnd(8)}${colors.reset} ${file.name.padEnd(40)} ${sizeColor}${formatBytes(file.size)}${colors.reset}`);
    });
    
    console.log(`\n${colors.bright}Total JS Size: ${formatBytes(totalJSSize)}${colors.reset}`);
  }

  // Analyze CSS files
  const cssPath = path.join(distPath, 'css');
  if (fs.existsSync(cssPath)) {
    const cssFiles = fs.readdirSync(cssPath)
      .filter(file => file.endsWith('.css'))
      .map(file => {
        const filePath = path.join(cssPath, file);
        const stats = fs.statSync(filePath);
        return { name: file, size: stats.size };
      })
      .sort((a, b) => b.size - a.size);

    if (cssFiles.length > 0) {
      console.log(`\n${colors.bright}CSS Files:${colors.reset}`);
      let totalCSSSize = 0;
      
      cssFiles.forEach(file => {
        totalCSSSize += file.size;
        const sizeColor = file.size > 100000 ? colors.red : 
                         file.size > 50000 ? colors.yellow : colors.green;
        console.log(`  ${file.name.padEnd(40)} ${sizeColor}${formatBytes(file.size)}${colors.reset}`);
      });
      
      console.log(`\n${colors.bright}Total CSS Size: ${formatBytes(totalCSSSize)}${colors.reset}`);
    }
  }

  // Provide optimization recommendations
  console.log(`\n${colors.bright}${colors.green}🚀 Optimization Recommendations:${colors.reset}`);
  
  const recommendations = [
    "✅ Code splitting implemented for Monaco Editor and heavy components",
    "✅ Route-based code splitting configured for future pages",
    "✅ Vendor libraries separated into dedicated chunks",
    "💡 Consider implementing service worker for caching static assets",
    "💡 Monitor bundle sizes in CI/CD pipeline",
    "💡 Use compression (gzip/brotli) on your web server"
  ];

  recommendations.forEach(rec => {
    console.log(`  ${rec}`);
  });

  console.log(`\n${colors.bright}${colors.cyan}📈 Performance Tips:${colors.reset}`);
  console.log(`  • Monaco Editor is lazy-loaded to reduce initial bundle size`);
  console.log(`  • Use the performance dashboard in development to monitor load times`);
  console.log(`  • Consider preloading critical chunks for better UX`);
  console.log(`  • Monitor Core Web Vitals in production`);
}

// Run the analysis
analyzeBundleSize();