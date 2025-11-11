import { createExpert } from './expertBase';
import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs-extra';
import path from 'path';

interface FlutterCodeFixerInput {
  flutterProjectPath: string; // Ruta al proyecto Flutter
  errors?: string[]; // Errores de compilación (opcional)
}

interface FlutterCodeFixerOutput {
  success: boolean;
  fixedFiles: string[];
  errors: string[];
  fixAttempts: number;
}

export const expertFlutterCodeFixer = createExpert({
  name: 'Flutter Code Fixer con Gemini Pro',
  systemPrompt: `Eres un experto SENIOR en Flutter/Dart con 10+ años de experiencia. Tu ÚNICA misión es CORREGIR código Dart que tiene errores de compilación.

## ERRORES QUE DEBES CORREGIR (CON EJEMPLOS)

### 1. DOBLE NULLABLE (int?? en vez de int?)
**Error:** \`Expected '}' before this. int?? id\`
**Código MALO:**
\`\`\`dart
class Usuario {
  final int?? id;  ❌ DOBLE ??
}
\`\`\`
**Código CORRECTO:**
\`\`\`dart
class Usuario {
  final int? id;  ✅ UN SOLO ?
}
\`\`\`

### 2. SERVICIOS NO ENCONTRADOS
**Error:** \`Type 'UsuarioService' not found\`
**Código MALO:**
\`\`\`dart
import '../models/usuario.dart';
// ❌ FALTA: import '../services/usuario_service.dart';

class UsuarioListScreen {
  final UsuarioService _service = UsuarioService(...);  ❌ No se encuentra
}
\`\`\`
**Código CORRECTO:**
\`\`\`dart
import '../models/usuario.dart';
import '../services/usuario_service.dart';  ✅ AGREGADO

class UsuarioListScreen {
  final UsuarioService _service = UsuarioService(...);  ✅ Ahora funciona
}
\`\`\`

### 3. CLASES DE PANTALLAS NO ENCONTRADAS
**Error:** \`Couldn't find constructor 'UsuarioDetailScreen'\`
**Código MALO:**
\`\`\`dart
// En list_screen:
Navigator.push(context, MaterialPageRoute(
  builder: (context) => UsuarioDetailScreen(item: item),  ❌ No importado
));
\`\`\`
**Código CORRECTO:**
\`\`\`dart
import 'usuario_detail_screen.dart';  ✅ AGREGADO

// En list_screen:
Navigator.push(context, MaterialPageRoute(
  builder: (context) => UsuarioDetailScreen(item: item),  ✅ Funciona
));
\`\`\`

### 4. CONVERSIÓN DE TIPOS INCORRECTA
**Error:** \`The argument type 'Object' can't be assigned to parameter type 'String'\`
**Código MALO:**
\`\`\`dart
Text(item.id ?? 'Sin nombre')  ❌ id es int, no String
\`\`\`
**Código CORRECTO:**
\`\`\`dart
Text(item.nombre ?? 'Sin nombre')  ✅ nombre es String
// O:
Text(item.id?.toString() ?? 'Sin ID')  ✅ Convertir a String
\`\`\`

### 5. ARCHIVOS .g.dart FALTANTES
**Error:** \`Error when reading 'lib/models/usuario.g.dart'\`
**Código MALO:**
\`\`\`dart
import 'package:json_annotation/json_annotation.dart';
part 'usuario.g.dart';  ❌ Este archivo no existe

@JsonSerializable()
class Usuario { ... }
\`\`\`
**Código CORRECTO:**
\`\`\`dart
// SIN json_annotation, JSON manual:
class Usuario {
  final int? id;
  
  Usuario({this.id});
  
  factory Usuario.fromJson(Map<String, dynamic> json) {
    return Usuario(id: json['id']);  ✅ Manual, sin .g.dart
  }
}
\`\`\`

## TU PROCESO PASO A PASO:

1. **Leer archivo completo con error**
2. **Identificar TODOS los errores en ese archivo**
3. **Corregir CADA UNO**:
   - int?? → int?
   - Agregar imports faltantes
   - Corregir nombres de clases
   - Ajustar tipos
4. **Devolver archivo COMPLETO corregido**
5. **NUNCA uses "..." o placeholders**

## FORMATO DE SALIDA:

Devuelve SOLO el código corregido, sin explicaciones ni markdown.
El código debe ser COMPLETO y funcional.`,

  async process(input: FlutterCodeFixerInput): Promise<FlutterCodeFixerOutput> {
    console.log('🔧 Iniciando Flutter Code Fixer...');
    
    const projectPath = input.flutterProjectPath;
    const fixedFiles: string[] = [];
    const errors: string[] = [];
    let fixAttempts = 0;
    const maxAttempts = 3;

    try {
      // 1. Ejecutar flutter analyze para detectar errores
      console.log('🔍 Analizando proyecto Flutter...');
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);

      let analyzeResult;
      try {
        analyzeResult = await execAsync('flutter analyze', { 
          cwd: projectPath,
          timeout: 60000 
        });
      } catch (error: any) {
        // flutter analyze falla si hay errores, pero stdout tiene la info
        analyzeResult = error;
      }

      const analyzeOutput = analyzeResult.stdout || analyzeResult.stderr || '';
      console.log('📊 Resultado de flutter analyze:');
      console.log(analyzeOutput.substring(0, 500)); // Primeros 500 chars

      // 2. Si no hay errores, retornar success
      if (analyzeOutput.includes('No issues found!')) {
        console.log('✅ No se encontraron errores en Flutter');
        return {
          success: true,
          fixedFiles: [],
          errors: [],
          fixAttempts: 0
        };
      }

      // 3. Detectar si hay errores (formato simple)
      const hasErrors = analyzeOutput.includes('issues found') || analyzeOutput.includes('Error:');
      
      if (!hasErrors) {
        console.log('✅ No se detectaron errores en Flutter');
        return {
          success: true,
          fixedFiles: [],
          errors: [],
          fixAttempts: 0
        };
      }

      console.log('🐛 Errores detectados en Flutter, procediendo a corrección masiva...');

      // 4. Obtener lista de archivos a corregir (buscar todos los modelos y screens)
      const libPath = path.join(projectPath, 'lib');
      const modelsPath = path.join(libPath, 'models');
      const screensPath = path.join(libPath, 'screens');
      
      const filesToFix: string[] = [];
      
      // Agregar todos los modelos
      if (await fs.pathExists(modelsPath)) {
        const modelFiles = await fs.readdir(modelsPath);
        for (const file of modelFiles) {
          if (file.endsWith('.dart') && !file.endsWith('.g.dart')) {
            filesToFix.push(path.join('lib/models', file));
          }
        }
      }
      
      // Agregar todas las pantallas
      if (await fs.pathExists(screensPath)) {
        const screenFiles = await fs.readdir(screensPath);
        for (const file of screenFiles) {
          if (file.endsWith('.dart')) {
            filesToFix.push(path.join('lib/screens', file));
          }
        }
      }

      console.log(`📁 ${filesToFix.length} archivos a verificar y corregir`);

      // 5. Intentar corregir cada archivo
      for (const relativeFile of filesToFix) {
        fixAttempts++;
        console.log(`🔧 Corrigiendo ${relativeFile}...`);

        try {
          // Leer archivo
          const filePath = path.join(projectPath, relativeFile);
          if (!await fs.pathExists(filePath)) {
            console.warn(`⚠️  Archivo no encontrado: ${filePath}`);
            continue;
          }

          const fileContent = await fs.readFile(filePath, 'utf-8');

          // Verificar si tiene errores obvios
          const hasObviousErrors = 
            fileContent.includes('int??') ||  // Doble nullable
            fileContent.includes('??') ||     // Podría ser doble ?
            fileContent.includes('[object Object]') ||  // Template error
            fileContent.match(/final \w+Service _service/) && !fileContent.includes("import '../services/");  // Servicio sin import

          if (!hasObviousErrors) {
            console.log(`   ✓ ${relativeFile} - Sin errores obvios`);
            continue;
          }

          // Usar IA para corregir
          const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
          if (!GEMINI_API_KEY) {
            console.warn('⚠️  GEMINI_API_KEY no configurada, aplicando fixes manuales...');
            
            // Fix manual básico
            let fixedContent = fileContent;
            fixedContent = fixedContent.replace(/int\?\?/g, 'int?');  // Fix int??
            fixedContent = fixedContent.replace(/double\?\?/g, 'double?');
            fixedContent = fixedContent.replace(/String\?\?/g, 'String?');
            fixedContent = fixedContent.replace(/bool\?\?/g, 'bool?');
            fixedContent = fixedContent.replace(/DateTime\?\?/g, 'DateTime?');
            
            await fs.writeFile(filePath, fixedContent);
            fixedFiles.push(relativeFile);
            console.log(`✅ Fixes manuales aplicados: ${relativeFile}`);
            continue;
          }

          const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
          const model = genAI.getGenerativeModel({ model: 'gemini-2.5-pro' });

          const prompt = `Corrige este archivo Dart de Flutter que tiene errores:

ARCHIVO: ${relativeFile}

CÓDIGO ACTUAL:
${fileContent}

INSTRUCCIONES CRÍTICAS:
1. Corrige int?? a int? (UN SOLO ?)
2. Si usa XxxService, agrega: import '../services/xxx_service.dart';
3. Si navega a XxxDetailScreen, agrega: import 'xxx_detail_screen.dart';
4. Si item.id es int, usa: item.id?.toString()
5. Devuelve TODO el archivo corregido

DEVUELVE SOLO EL CÓDIGO DART, SIN MARKDOWN NI EXPLICACIONES.`;

          const result = await model.generateContent(prompt);
          const response = result.response;
          let correctedCode = response.text();

          // Limpiar respuesta
          correctedCode = correctedCode.replace(/```dart\n?/g, '').replace(/```\n?/g, '').trim();

          // Validaciones post-IA
          correctedCode = correctedCode.replace(/int\?\?/g, 'int?');
          correctedCode = correctedCode.replace(/\[object Object\]/g, 'Entity');

          // Guardar archivo corregido
          await fs.writeFile(filePath, correctedCode);
          fixedFiles.push(relativeFile);
          console.log(`✅ Archivo corregido con IA: ${relativeFile}`);

        } catch (fixError: any) {
          console.error(`❌ Error corrigiendo ${relativeFile}:`, fixError.message);
          errors.push(`Error corrigiendo ${relativeFile}: ${fixError.message}`);
        }
      }

      // 6. Verificar si se corrigieron todos los errores
      console.log('🔍 Verificando correcciones...');
      let finalCheck;
      try {
        finalCheck = await execAsync('flutter analyze', {
          cwd: projectPath,
          timeout: 60000
        });
      } catch (error: any) {
        finalCheck = error;
      }

      const finalOutput = finalCheck.stdout || finalCheck.stderr || '';
      const success = finalOutput.includes('No issues found!') || finalOutput.includes('0 issues found');

      console.log(success ? '✅ Todos los errores corregidos' : '⚠️  Aún hay errores pendientes');

      return {
        success,
        fixedFiles,
        errors,
        fixAttempts
      };

    } catch (error: any) {
      console.error('❌ Error en expertFlutterCodeFixer:', error);
      return {
        success: false,
        fixedFiles,
        errors: [error.message],
        fixAttempts
      };
    }
  }
});

