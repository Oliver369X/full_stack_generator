"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.expertFlutterGenerator = void 0;
const expertBase_1 = require("./expertBase");
const expertBackendAnalyzer_1 = require("./expertBackendAnalyzer");
const expertFlutterCodeFixerV2_1 = require("./expertFlutterCodeFixerV2");
const FlutterTemplateEngine_1 = require("../generators/FlutterTemplateEngine");
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const archiver_1 = __importDefault(require("archiver"));
exports.expertFlutterGenerator = (0, expertBase_1.createExpert)({
    name: 'Flutter App Generator',
    systemPrompt: `Eres un sistema automatizado para generar aplicaciones Flutter completas a partir de un backend Spring Boot.

Tu función principal es:
1. Analizar el backend Spring Boot (entidades, endpoints, DTOs)
2. Generar código Flutter optimizado y funcional
3. Integrar comunicación completa con el backend
4. Empaquetar la aplicación Flutter lista para ejecutar

El código generado incluye:
- Modelos Dart que mapean las entidades del backend
- Servicios para consumir todos los endpoints REST
- Pantallas CRUD completas para cada entidad
- Configuración automática de URLs y endpoints
- Manejo de errores y estados de carga
- Navegación entre pantallas

La aplicación Flutter resultante es completamente funcional y puede comunicarse con el backend sin configuración adicional.`,
    async process(input) {
        console.log('🎨 Iniciando generación de aplicación Flutter...');
        const tempAppName = `flutter_app_${Date.now()}`;
        const tempDir = path_1.default.join(__dirname, `../../../temp/${tempAppName}`);
        const baseTemplatePath = path_1.default.join(__dirname, '../templates/flutter_base_template');
        try {
            // 1. Analizar el backend Spring Boot
            console.log('🔍 Paso 1/5: Analizando backend Spring Boot...');
            const backendAnalysis = await expertBackendAnalyzer_1.expertBackendAnalyzer.process({
                springBootZip: input.springBootZip
            });
            console.log(`✅ Backend analizado: ${backendAnalysis.entities.length} entidades, ${backendAnalysis.endpoints.length} endpoints`);
            // Validar que haya entidades
            if (backendAnalysis.entities.length === 0) {
                throw new Error('No se encontraron entidades en el backend. Verifica que el ZIP contenga archivos Entity.java');
            }
            // 2. Copiar plantilla base de Flutter
            console.log('📁 Paso 2/5: Copiando plantilla base de Flutter...');
            await fs_extra_1.default.emptyDir(tempDir);
            await fs_extra_1.default.copy(baseTemplatePath, tempDir);
            console.log(`✅ Plantilla base copiada a ${tempDir}`);
            // 3. Preparar configuración
            const config = {
                projectName: input.config?.projectName || backendAnalysis.projectName.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
                appName: input.config?.appName || backendAnalysis.projectName,
                baseUrl: backendAnalysis.baseUrl,
                includeAuth: input.config?.includeAuth !== undefined ? input.config.includeAuth : backendAnalysis.hasAuth,
                packageName: input.config?.packageName || backendAnalysis.packageName.replace(/\./g, '_')
            };
            // 3.5 Agregar soporte WEB automáticamente
            console.log('🌐 Paso 3.5/5: Agregando soporte web a Flutter...');
            await addWebSupport(tempDir, config.projectName);
            console.log(`✅ Soporte web agregado`);
            // 4. Generar archivos dinámicos (modelos, servicios, pantallas)
            console.log('⚙️  Paso 4/5: Generando código Flutter...');
            const templateEngine = new FlutterTemplateEngine_1.FlutterTemplateEngine();
            const generatedFiles = await templateEngine.generateProject(backendAnalysis, config);
            console.log(`✅ ${generatedFiles.length} archivos generados`);
            // 5. Escribir archivos generados
            console.log('💾 Paso 5/5: Escribiendo archivos...');
            for (const file of generatedFiles) {
                const filePath = path_1.default.join(tempDir, file.path);
                await fs_extra_1.default.ensureDir(path_1.default.dirname(filePath));
                await fs_extra_1.default.writeFile(filePath, file.content);
                console.log(`   ✓ ${file.path}`);
            }
            // 6. Actualizar nombres de paquete en archivos Android/iOS si es necesario
            await updateProjectNames(tempDir, config.projectName, config.packageName);
            // 6.5. CORRECCIÓN EXHAUSTIVA CON IA (2 PASADAS)
            console.log('🤖 Paso 6.5/7: Corrigiendo código Flutter (2 pasadas exhaustivas)...');
            try {
                const fixResult = await expertFlutterCodeFixerV2_1.expertFlutterCodeFixerV2.process({
                    flutterProjectPath: tempDir
                });
                console.log(`\n📊 RESULTADO DE CORRECCIÓN:`);
                console.log(`   - Archivos corregidos: ${fixResult.fixedFiles.length}`);
                console.log(`   - Total de fixes: ${fixResult.totalFixes}`);
                console.log(`   - Errores restantes: ${fixResult.errors.length}`);
                if (fixResult.success) {
                    console.log(`   ✅ Estado: PROYECTO SIN ERRORES\n`);
                }
                else {
                    console.log(`   ⚠️  Estado: Correcciones aplicadas, puede haber warnings menores\n`);
                }
            }
            catch (fixError) {
                console.error(`❌ Error ejecutando Flutter Code Fixer V2:`, fixError.message);
                // Continuar de todos modos
            }
            // 7. Empaquetar en ZIP
            console.log('📦 Paso 7/7: Empaquetando aplicación Flutter...');
            const zipBuffer = await createFlutterZip(tempDir);
            console.log(`✅ Aplicación Flutter generada exitosamente (${(zipBuffer.length / 1024 / 1024).toFixed(2)} MB)`);
            console.log(`📊 Resumen:`);
            console.log(`   - ${backendAnalysis.entities.length} entidades`);
            console.log(`   - ${backendAnalysis.endpoints.length} endpoints`);
            console.log(`   - ${backendAnalysis.entities.length * 3} pantallas (lista, detalle, formulario)`);
            console.log(`   - ${backendAnalysis.entities.length} servicios API`);
            console.log(`   - ${backendAnalysis.entities.length} modelos Dart`);
            // Limpiar directorio temporal
            try {
                await fs_extra_1.default.remove(tempDir);
                console.log(`🗑️  Directorio temporal eliminado`);
            }
            catch (cleanupError) {
                console.warn(`⚠️  No se pudo eliminar el directorio temporal: ${tempDir}`);
            }
            return zipBuffer;
        }
        catch (error) {
            console.error('❌ Error generando aplicación Flutter:', error);
            // Intentar limpiar
            if (await fs_extra_1.default.pathExists(tempDir)) {
                try {
                    await fs_extra_1.default.remove(tempDir);
                }
                catch { }
            }
            throw new Error(`Error al generar aplicación Flutter: ${error.message}`);
        }
    }
});
/**
 * Agrega soporte WEB al proyecto Flutter
 */
async function addWebSupport(projectDir, projectName) {
    try {
        const webDir = path_1.default.join(projectDir, 'web');
        await fs_extra_1.default.ensureDir(webDir);
        // index.html
        const indexHtml = `<!DOCTYPE html>
<html>
<head>
  <base href="$FLUTTER_BASE_HREF">
  <meta charset="UTF-8">
  <meta content="IE=Edge" http-equiv="X-UA-Compatible">
  <meta name="description" content="Aplicación Flutter Web generada automáticamente">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black">
  <meta name="apple-mobile-web-app-title" content="${projectName}">
  <link rel="apple-touch-icon" href="icons/Icon-192.png">
  <link rel="icon" type="image/png" href="favicon.png"/>
  <title>${projectName}</title>
  <link rel="manifest" href="manifest.json">
  <script>
    var serviceWorkerVersion = null;
  </script>
  <script src="flutter_bootstrap.js" async></script>
</head>
<body>
  <script>
    window.addEventListener('load', function(ev) {
      _flutter.loader.loadEntrypoint({
        serviceWorker: {
          serviceWorkerVersion: serviceWorkerVersion,
        },
        onEntrypointLoaded: function(engineInitializer) {
          engineInitializer.initializeEngine().then(function(appRunner) {
            appRunner.runApp();
          });
        }
      });
    });
  </script>
</body>
</html>`;
        await fs_extra_1.default.writeFile(path_1.default.join(webDir, 'index.html'), indexHtml);
        // manifest.json
        const manifest = {
            "name": projectName,
            "short_name": projectName,
            "start_url": ".",
            "display": "standalone",
            "background_color": "#0175C2",
            "theme_color": "#0175C2",
            "description": "Aplicación Flutter Web",
            "orientation": "portrait-primary",
            "prefer_related_applications": false,
            "icons": [
                {
                    "src": "icons/Icon-192.png",
                    "sizes": "192x192",
                    "type": "image/png"
                },
                {
                    "src": "icons/Icon-512.png",
                    "sizes": "512x512",
                    "type": "image/png"
                }
            ]
        };
        await fs_extra_1.default.writeFile(path_1.default.join(webDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
        // favicon.png (placeholder simple)
        const faviconBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        await fs_extra_1.default.writeFile(path_1.default.join(webDir, 'favicon.png'), Buffer.from(faviconBase64, 'base64'));
        console.log('   ✓ web/index.html creado');
        console.log('   ✓ web/manifest.json creado');
        console.log('   ✓ web/favicon.png creado');
    }
    catch (error) {
        console.warn('⚠️  Error agregando soporte web:', error);
        // No lanzar error, no es crítico
    }
}
/**
 * Actualiza nombres de paquete y proyecto en archivos de configuración
 */
async function updateProjectNames(projectDir, projectName, packageName) {
    try {
        // Actualizar pubspec.yaml
        const pubspecPath = path_1.default.join(projectDir, 'pubspec.yaml');
        if (await fs_extra_1.default.pathExists(pubspecPath)) {
            let pubspec = await fs_extra_1.default.readFile(pubspecPath, 'utf-8');
            pubspec = pubspec.replace(/name:\s*\w+/, `name: ${projectName}`);
            await fs_extra_1.default.writeFile(pubspecPath, pubspec);
            console.log('   ✓ pubspec.yaml actualizado');
        }
        // Actualizar AndroidManifest.xml
        const manifestPath = path_1.default.join(projectDir, 'android/app/src/main/AndroidManifest.xml');
        if (await fs_extra_1.default.pathExists(manifestPath)) {
            let manifest = await fs_extra_1.default.readFile(manifestPath, 'utf-8');
            manifest = manifest.replace(/package="[^"]+"/g, `package="com.example.${packageName}"`);
            manifest = manifest.replace(/android:label="[^"]+"/g, `android:label="${projectName}"`);
            await fs_extra_1.default.writeFile(manifestPath, manifest);
            console.log('   ✓ AndroidManifest.xml actualizado');
        }
        // Actualizar build.gradle
        const buildGradlePath = path_1.default.join(projectDir, 'android/app/build.gradle');
        if (await fs_extra_1.default.pathExists(buildGradlePath)) {
            let buildGradle = await fs_extra_1.default.readFile(buildGradlePath, 'utf-8');
            buildGradle = buildGradle.replace(/applicationId\s+"[^"]+"/g, `applicationId "com.example.${packageName}"`);
            await fs_extra_1.default.writeFile(buildGradlePath, buildGradle);
            console.log('   ✓ build.gradle actualizado');
        }
        // Actualizar MainActivity.kt
        const mainActivityPath = path_1.default.join(projectDir, 'android/app/src/main/kotlin/com/example/temp_project/MainActivity.kt');
        if (await fs_extra_1.default.pathExists(mainActivityPath)) {
            let mainActivity = await fs_extra_1.default.readFile(mainActivityPath, 'utf-8');
            mainActivity = mainActivity.replace(/package\s+[\w.]+/g, `package com.example.${packageName}`);
            // Mover archivo a la nueva ubicación
            const newMainActivityDir = path_1.default.join(projectDir, `android/app/src/main/kotlin/com/example/${packageName}`);
            await fs_extra_1.default.ensureDir(newMainActivityDir);
            const newMainActivityPath = path_1.default.join(newMainActivityDir, 'MainActivity.kt');
            await fs_extra_1.default.writeFile(newMainActivityPath, mainActivity);
            // Eliminar directorio antiguo si está vacío
            try {
                await fs_extra_1.default.remove(path_1.default.join(projectDir, 'android/app/src/main/kotlin/com/example/temp_project'));
            }
            catch { }
            console.log('   ✓ MainActivity.kt actualizado y movido');
        }
    }
    catch (error) {
        console.warn('⚠️  Error actualizando nombres de proyecto:', error);
        // No lanzar error, no es crítico
    }
}
/**
 * Crea un archivo ZIP del proyecto Flutter
 */
function createFlutterZip(projectDir) {
    return new Promise((resolve, reject) => {
        const archive = (0, archiver_1.default)('zip', {
            zlib: { level: 9 } // Máxima compresión
        });
        const buffers = [];
        archive.on('data', (buffer) => buffers.push(buffer));
        archive.on('end', () => resolve(Buffer.concat(buffers)));
        archive.on('error', (err) => reject(err));
        // Excluir directorios innecesarios
        archive.glob('**/*', {
            cwd: projectDir,
            ignore: [
                'build/**',
                '.dart_tool/**',
                '.idea/**',
                '.gradle/**',
                'android/.gradle/**',
                'android/app/build/**',
                'ios/Pods/**',
                'ios/.symlinks/**',
                '.flutter-plugins',
                '.flutter-plugins-dependencies',
                '.packages',
                'pubspec.lock'
            ]
        });
        archive.finalize();
    });
}
