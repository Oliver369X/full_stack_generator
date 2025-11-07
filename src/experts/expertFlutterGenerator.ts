import { createExpert } from './expertBase';
import { expertBackendAnalyzer } from './expertBackendAnalyzer';
import { FlutterTemplateEngine, BackendAnalysis } from '../generators/FlutterTemplateEngine';
import fs from 'fs-extra';
import path from 'path';
import archiver from 'archiver';

interface FlutterGeneratorInput {
  springBootZip: Buffer; // ZIP del backend Spring Boot generado
  config?: {
    projectName?: string;
    appName?: string;
    packageName?: string;
    includeAuth?: boolean;
  };
}

export const expertFlutterGenerator = createExpert({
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

  async process(input: FlutterGeneratorInput): Promise<Buffer | string> {
    console.log('🎨 Iniciando generación de aplicación Flutter...');

    const tempAppName = `flutter_app_${Date.now()}`;
    const tempDir = path.join(__dirname, `../../../temp/${tempAppName}`);
    const baseTemplatePath = path.join(__dirname, '../templates/flutter_base_template');

    try {
      // 1. Analizar el backend Spring Boot
      console.log('🔍 Paso 1/5: Analizando backend Spring Boot...');
      const backendAnalysis = await expertBackendAnalyzer.process({
        springBootZip: input.springBootZip
      });

      console.log(`✅ Backend analizado: ${backendAnalysis.entities.length} entidades, ${backendAnalysis.endpoints.length} endpoints`);

      // Validar que haya entidades
      if (backendAnalysis.entities.length === 0) {
        throw new Error('No se encontraron entidades en el backend. Verifica que el ZIP contenga archivos Entity.java');
      }

      // 2. Copiar plantilla base de Flutter
      console.log('📁 Paso 2/5: Copiando plantilla base de Flutter...');
      await fs.emptyDir(tempDir);
      await fs.copy(baseTemplatePath, tempDir);
      console.log(`✅ Plantilla base copiada a ${tempDir}`);

      // 3. Generar archivos dinámicos (modelos, servicios, pantallas)
      console.log('⚙️  Paso 3/5: Generando código Flutter...');
      const templateEngine = new FlutterTemplateEngine();
      
      const config = {
        projectName: input.config?.projectName || backendAnalysis.projectName.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
        appName: input.config?.appName || backendAnalysis.projectName,
        baseUrl: backendAnalysis.baseUrl,
        includeAuth: input.config?.includeAuth !== undefined ? input.config.includeAuth : backendAnalysis.hasAuth,
        packageName: input.config?.packageName || backendAnalysis.packageName.replace(/\./g, '_')
      };

      const generatedFiles = await templateEngine.generateProject(
        backendAnalysis as BackendAnalysis,
        config
      );

      console.log(`✅ ${generatedFiles.length} archivos generados`);

      // 4. Escribir archivos generados
      console.log('💾 Paso 4/5: Escribiendo archivos...');
      for (const file of generatedFiles) {
        const filePath = path.join(tempDir, file.path);
        await fs.ensureDir(path.dirname(filePath));
        await fs.writeFile(filePath, file.content);
        console.log(`   ✓ ${file.path}`);
      }

      // 5. Actualizar nombres de paquete en archivos Android/iOS si es necesario
      await updateProjectNames(tempDir, config.projectName, config.packageName);

      // 6. Empaquetar en ZIP
      console.log('📦 Paso 5/5: Empaquetando aplicación Flutter...');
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
        await fs.remove(tempDir);
        console.log(`🗑️  Directorio temporal eliminado`);
      } catch (cleanupError) {
        console.warn(`⚠️  No se pudo eliminar el directorio temporal: ${tempDir}`);
      }

      return zipBuffer;

    } catch (error: any) {
      console.error('❌ Error generando aplicación Flutter:', error);
      
      // Intentar limpiar
      if (await fs.pathExists(tempDir)) {
        try {
          await fs.remove(tempDir);
        } catch {}
      }
      
      throw new Error(`Error al generar aplicación Flutter: ${error.message}`);
    }
  }
});

/**
 * Actualiza nombres de paquete y proyecto en archivos de configuración
 */
async function updateProjectNames(
  projectDir: string,
  projectName: string,
  packageName: string
): Promise<void> {
  try {
    // Actualizar pubspec.yaml
    const pubspecPath = path.join(projectDir, 'pubspec.yaml');
    if (await fs.pathExists(pubspecPath)) {
      let pubspec = await fs.readFile(pubspecPath, 'utf-8');
      pubspec = pubspec.replace(/name:\s*\w+/, `name: ${projectName}`);
      await fs.writeFile(pubspecPath, pubspec);
      console.log('   ✓ pubspec.yaml actualizado');
    }

    // Actualizar AndroidManifest.xml
    const manifestPath = path.join(projectDir, 'android/app/src/main/AndroidManifest.xml');
    if (await fs.pathExists(manifestPath)) {
      let manifest = await fs.readFile(manifestPath, 'utf-8');
      manifest = manifest.replace(/package="[^"]+"/g, `package="com.example.${packageName}"`);
      manifest = manifest.replace(/android:label="[^"]+"/g, `android:label="${projectName}"`);
      await fs.writeFile(manifestPath, manifest);
      console.log('   ✓ AndroidManifest.xml actualizado');
    }

    // Actualizar build.gradle
    const buildGradlePath = path.join(projectDir, 'android/app/build.gradle');
    if (await fs.pathExists(buildGradlePath)) {
      let buildGradle = await fs.readFile(buildGradlePath, 'utf-8');
      buildGradle = buildGradle.replace(/applicationId\s+"[^"]+"/g, `applicationId "com.example.${packageName}"`);
      await fs.writeFile(buildGradlePath, buildGradle);
      console.log('   ✓ build.gradle actualizado');
    }

    // Actualizar MainActivity.kt
    const mainActivityPath = path.join(projectDir, 'android/app/src/main/kotlin/com/example/temp_project/MainActivity.kt');
    if (await fs.pathExists(mainActivityPath)) {
      let mainActivity = await fs.readFile(mainActivityPath, 'utf-8');
      mainActivity = mainActivity.replace(/package\s+[\w.]+/g, `package com.example.${packageName}`);
      
      // Mover archivo a la nueva ubicación
      const newMainActivityDir = path.join(projectDir, `android/app/src/main/kotlin/com/example/${packageName}`);
      await fs.ensureDir(newMainActivityDir);
      const newMainActivityPath = path.join(newMainActivityDir, 'MainActivity.kt');
      await fs.writeFile(newMainActivityPath, mainActivity);
      
      // Eliminar directorio antiguo si está vacío
      try {
        await fs.remove(path.join(projectDir, 'android/app/src/main/kotlin/com/example/temp_project'));
      } catch {}
      
      console.log('   ✓ MainActivity.kt actualizado y movido');
    }

  } catch (error) {
    console.warn('⚠️  Error actualizando nombres de proyecto:', error);
    // No lanzar error, no es crítico
  }
}

/**
 * Crea un archivo ZIP del proyecto Flutter
 */
function createFlutterZip(projectDir: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const archive = archiver('zip', {
      zlib: { level: 9 } // Máxima compresión
    });

    const buffers: Buffer[] = [];
    
    archive.on('data', (buffer: Buffer) => buffers.push(buffer));
    archive.on('end', () => resolve(Buffer.concat(buffers)));
    archive.on('error', (err: Error) => reject(err));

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

