const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Paths
const sourceLogo = path.join(__dirname, '../assets/images/Runbout__FC_Icon.png');
const outputDir = path.join(__dirname, '../assets/images');

// Icon configurations
const icons = [
  {
    name: 'icon.png',
    size: 1024,
    logoScale: 0.80, // Logo takes up 80% of the icon
    backgroundColor: '#FFFFFF'
  },
  {
    name: 'adaptive-icon.png',
    size: 1024,
    logoScale: 0.66, // Logo scaled to 66% to stay within safe zone
    backgroundColor: '#FFFFFF'
  },
  {
    name: 'favicon.png',
    size: 48,
    logoScale: 0.80,
    backgroundColor: '#FFFFFF'
  }
];

async function generateIcons() {
  console.log('🎨 Starting icon generation...\n');

  // Check if source logo exists
  if (!fs.existsSync(sourceLogo)) {
    console.error(`❌ Source logo not found at: ${sourceLogo}`);
    process.exit(1);
  }

  // Get source logo metadata
  const sourceMetadata = await sharp(sourceLogo).metadata();
  console.log(`📏 Source logo dimensions: ${sourceMetadata.width}x${sourceMetadata.height}\n`);

  for (const icon of icons) {
    try {
      console.log(`⚙️  Generating ${icon.name}...`);
      
      // Calculate logo dimensions to fit within the icon at the specified scale
      const logoSize = Math.round(icon.size * icon.logoScale);
      
      // Resize the logo while maintaining aspect ratio and fitting within logoSize
      const resizedLogo = await sharp(sourceLogo)
        .resize(logoSize, logoSize, {
          fit: 'inside',
          withoutEnlargement: false
        })
        .toBuffer();

      // Get the dimensions of the resized logo
      const resizedMetadata = await sharp(resizedLogo).metadata();
      
      // Calculate position to center the logo
      const left = Math.round((icon.size - resizedMetadata.width) / 2);
      const top = Math.round((icon.size - resizedMetadata.height) / 2);

      // Create the icon with background and centered logo
      await sharp({
        create: {
          width: icon.size,
          height: icon.size,
          channels: 4,
          background: icon.backgroundColor
        }
      })
        .composite([{
          input: resizedLogo,
          left: left,
          top: top
        }])
        .png()
        .toFile(path.join(outputDir, icon.name));

      console.log(`   ✅ ${icon.name} created (${icon.size}x${icon.size}, logo at ${Math.round(icon.logoScale * 100)}%)`);
    } catch (error) {
      console.error(`   ❌ Error generating ${icon.name}:`, error.message);
      process.exit(1);
    }
  }

  console.log('\n🎉 All icons generated successfully!');
  console.log('\nNext steps:');
  console.log('1. Check the generated icons in assets/images/');
  console.log('2. Rebuild your app to see the new icons on device');
  console.log('3. For Android: Run `npx expo prebuild --clean` then rebuild');
}

generateIcons().catch(error => {
  console.error('❌ Icon generation failed:', error);
  process.exit(1);
});
