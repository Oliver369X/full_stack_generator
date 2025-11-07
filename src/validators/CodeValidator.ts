import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs-extra';
import path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';

const execAsync = promisify(exec);

export interface ValidationResult {
  success: boolean;
  type: 'backend' | 'frontend';
  errors: CompilationError[];
  warnings: string[];
  correctionAttempts: number;
  finalCode?: Record<string, string>; // archivos corregidos
}

export interface CompilationError {
  file: string;
  line?: number;
  column?: number;
  message: string;
  severity: 'error' | 'warning';
  code?: string;
}

export class CodeValidator {
  private maxCorrectionAttempts = 3;

  /**
   * Valida y compila un proyecto Spring Boot
   */
  async validateSpringBoot(projectPath: string): Promise<ValidationResult> {
    console.log('🔍 Validando proyecto Spring Boot...');
    
    let attempt = 0;
    let errors: CompilationError[] = [];
    
    while (attempt < this.maxCorrectionAttempts) {
      attempt++;
      console.log(`   Intento ${attempt}/${this.maxCorrectionAttempts}`);

      try {
        // 1. Verificar estructura básica
        await this.verifySpringBootStructure(projectPath);

        // 2. Intentar compilación
        const { stdout, stderr } = await execAsync('mvn clean compile -q', {
          cwd: projectPath,
          timeout: 120000 // 2 minutos
        });

        // Si llegamos aquí, compilación exitosa
        console.log('✅ Proyecto Spring Boot compilado exitosamente');
        return {
          success: true,
          type: 'backend',
          errors: [],
          warnings: this.extractWarnings(stdout + stderr),
          correctionAttempts: attempt
        };

      } catch (error: any) {
        console.warn(`⚠️  Error en compilación (intento ${attempt}):`);
        
        // Parsear errores de Maven
        errors = this.parseMavenErrors(error.stdout + error.stderr);
        console.log(`   ${errors.length} errores encontrados`);

        if (attempt < this.maxCorrectionAttempts) {
          // Intentar corrección automática
          console.log('   🔧 Intentando corrección automática...');
          const corrected = await this.correctSpringBootErrors(projectPath, errors);
          
          if (!corrected) {
            console.log('   ❌ No se pudieron corregir los errores automáticamente');
            break;
          }
          
          console.log('   ✅ Correcciones aplicadas, reintentando compilación...');
        }
      }
    }

    // Si llegamos aquí, no se pudo compilar
    return {
      success: false,
      type: 'backend',
      errors,
      warnings: [],
      correctionAttempts: attempt
    };
  }

  /**
   * Valida un proyecto Flutter
   */
  async validateFlutter(projectPath: string): Promise<ValidationResult> {
    console.log('🔍 Validando proyecto Flutter...');
    
    let attempt = 0;
    let errors: CompilationError[] = [];
    
    while (attempt < this.maxCorrectionAttempts) {
      attempt++;
      console.log(`   Intento ${attempt}/${this.maxCorrectionAttempts}`);

      try {
        // 1. Verificar estructura básica
        await this.verifyFlutterStructure(projectPath);

        // 2. flutter pub get
        console.log('   📦 Ejecutando flutter pub get...');
        await execAsync('flutter pub get', {
          cwd: projectPath,
          timeout: 120000
        });

        // 3. flutter analyze
        console.log('   🔍 Ejecutando flutter analyze...');
        const { stdout, stderr } = await execAsync('flutter analyze', {
          cwd: projectPath,
          timeout: 120000
        });

        // Parsear salida de analyze
        errors = this.parseFlutterAnalyzeOutput(stdout + stderr);

        if (errors.filter(e => e.severity === 'error').length === 0) {
          console.log('✅ Proyecto Flutter validado exitosamente');
          return {
            success: true,
            type: 'frontend',
            errors: errors.filter(e => e.severity === 'warning'),
            warnings: errors.filter(e => e.severity === 'warning').map(e => e.message),
            correctionAttempts: attempt
          };
        }

        // Hay errores, intentar corregir
        if (attempt < this.maxCorrectionAttempts) {
          console.log('   🔧 Intentando corrección automática...');
          const corrected = await this.correctFlutterErrors(projectPath, errors);
          
          if (!corrected) {
            console.log('   ❌ No se pudieron corregir los errores automáticamente');
            break;
          }
          
          console.log('   ✅ Correcciones aplicadas, revalidando...');
        }

      } catch (error: any) {
        console.warn(`⚠️  Error en validación (intento ${attempt}):`, error.message);
        
        if (attempt >= this.maxCorrectionAttempts) {
          return {
            success: false,
            type: 'frontend',
            errors: [{
              file: 'general',
              message: error.message,
              severity: 'error'
            }],
            warnings: [],
            correctionAttempts: attempt
          };
        }
      }
    }

    return {
      success: false,
      type: 'frontend',
      errors,
      warnings: [],
      correctionAttempts: attempt
    };
  }

  /**
   * Verifica estructura básica de Spring Boot
   */
  private async verifySpringBootStructure(projectPath: string): Promise<void> {
    const requiredFiles = [
      'pom.xml',
      'src/main/java',
      'src/main/resources'
    ];

    for (const file of requiredFiles) {
      const fullPath = path.join(projectPath, file);
      if (!await fs.pathExists(fullPath)) {
        throw new Error(`Archivo/directorio requerido no encontrado: ${file}`);
      }
    }
  }

  /**
   * Verifica estructura básica de Flutter
   */
  private async verifyFlutterStructure(projectPath: string): Promise<void> {
    const requiredFiles = [
      'pubspec.yaml',
      'lib/main.dart'
    ];

    for (const file of requiredFiles) {
      const fullPath = path.join(projectPath, file);
      if (!await fs.pathExists(fullPath)) {
        throw new Error(`Archivo requerido no encontrado: ${file}`);
      }
    }
  }

  /**
   * Parsea errores de Maven
   */
  private parseMavenErrors(output: string): CompilationError[] {
    const errors: CompilationError[] = [];
    const lines = output.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Formato típico: [ERROR] /path/File.java:[line,column] error message
      const errorMatch = line.match(/\[ERROR\]\s+(.+\.java):\[(\d+),(\d+)\]\s+(.+)/);
      if (errorMatch) {
        errors.push({
          file: errorMatch[1],
          line: parseInt(errorMatch[2]),
          column: parseInt(errorMatch[3]),
          message: errorMatch[4],
          severity: 'error'
        });
      }

      // Formato alternativo
      const altErrorMatch = line.match(/\[ERROR\]\s+(.+\.java):\s*(.+)/);
      if (altErrorMatch && !errorMatch) {
        errors.push({
          file: altErrorMatch[1],
          message: altErrorMatch[2],
          severity: 'error'
        });
      }
    }

    return errors;
  }

  /**
   * Parsea salida de flutter analyze
   */
  private parseFlutterAnalyzeOutput(output: string): CompilationError[] {
    const errors: CompilationError[] = [];
    const lines = output.split('\n');

    for (const line of lines) {
      // Formato: error • message • file:line:column • code
      const match = line.match(/(error|warning|info)\s+•\s+(.+?)\s+•\s+(.+):(\d+):(\d+)\s+•\s+(.+)/);
      if (match) {
        errors.push({
          severity: match[1] === 'error' ? 'error' : 'warning',
          message: match[2],
          file: match[3],
          line: parseInt(match[4]),
          column: parseInt(match[5]),
          code: match[6]
        });
      }
    }

    return errors;
  }

  /**
   * Extrae warnings de la salida
   */
  private extractWarnings(output: string): string[] {
    const warnings: string[] = [];
    const lines = output.split('\n');

    for (const line of lines) {
      if (line.includes('[WARNING]')) {
        warnings.push(line.replace('[WARNING]', '').trim());
      }
    }

    return warnings;
  }

  /**
   * Corrige errores de Spring Boot automáticamente
   */
  private async correctSpringBootErrors(
    projectPath: string,
    errors: CompilationError[]
  ): Promise<boolean> {
    if (errors.length === 0) return true;

    console.log(`   Corrigiendo ${errors.length} errores...`);

    for (const error of errors) {
      try {
        // Leer archivo con error
        const filePath = path.join(projectPath, error.file);
        if (!await fs.pathExists(filePath)) continue;

        let content = await fs.readFile(filePath, 'utf-8');

        // Aplicar correcciones conocidas
        content = this.applyCommonSpringBootFixes(content, error);

        // Guardar archivo corregido
        await fs.writeFile(filePath, content);
        console.log(`     ✓ Corregido: ${error.file}`);

      } catch (err) {
        console.warn(`     ✗ No se pudo corregir: ${error.file}`);
      }
    }

    return true;
  }

  /**
   * Corrige errores de Flutter automáticamente
   */
  private async correctFlutterErrors(
    projectPath: string,
    errors: CompilationError[]
  ): Promise<boolean> {
    if (errors.length === 0) return true;

    const errorFiles = errors.filter(e => e.severity === 'error');
    console.log(`   Corrigiendo ${errorFiles.length} errores...`);

    for (const error of errorFiles) {
      try {
        const filePath = path.join(projectPath, error.file);
        if (!await fs.pathExists(filePath)) continue;

        let content = await fs.readFile(filePath, 'utf-8');

        // Aplicar correcciones conocidas
        content = this.applyCommonFlutterFixes(content, error);

        await fs.writeFile(filePath, content);
        console.log(`     ✓ Corregido: ${error.file}`);

      } catch (err) {
        console.warn(`     ✗ No se pudo corregir: ${error.file}`);
      }
    }

    return true;
  }

  /**
   * Aplica correcciones comunes de Spring Boot
   */
  private applyCommonSpringBootFixes(content: string, error: CompilationError): string {
    // Imports faltantes
    if (error.message.includes('cannot find symbol') && error.message.includes('List')) {
      if (!content.includes('import java.util.List;')) {
        content = 'import java.util.List;\n' + content;
      }
    }

    if (error.message.includes('cannot find symbol') && error.message.includes('ArrayList')) {
      if (!content.includes('import java.util.ArrayList;')) {
        content = 'import java.util.ArrayList;\n' + content;
      }
    }

    // LocalDateTime
    if (error.message.includes('cannot find symbol') && error.message.includes('LocalDateTime')) {
      if (!content.includes('import java.time.LocalDateTime;')) {
        content = 'import java.time.LocalDateTime;\n' + content;
      }
    }

    // Nullable issues con Optional
    if (error.message.includes('Optional') && !content.includes('import java.util.Optional;')) {
      content = 'import java.util.Optional;\n' + content;
    }

    return content;
  }

  /**
   * Aplica correcciones comunes de Flutter
   */
  private applyCommonFlutterFixes(content: string, error: CompilationError): string {
    // Const missing
    if (error.message.includes('const')) {
      // Agregar const donde sea apropiado
      content = content.replace(/\bnew\s+(\w+)\(/g, 'const $1(');
    }

    // Unused imports
    if (error.message.includes('unused_import')) {
      const importMatch = error.message.match(/import '([^']+)'/);
      if (importMatch) {
        const importLine = `import '${importMatch[1]}';`;
        content = content.replace(new RegExp(`${importLine}\\s*\\n?`, 'g'), '');
      }
    }

    // Missing return
    if (error.message.includes('must return')) {
      // Agregar return null; al final de funciones
      content = content.replace(/(\w+\s+\w+\([^)]*\)\s*{[^}]*)}/g, '$1\n  return null;\n}');
    }

    return content;
  }

  /**
   * Corrección avanzada con IA (Gemini) - para errores complejos
   */
  async correctWithAI(
    filePath: string,
    content: string,
    error: CompilationError
  ): Promise<string | null> {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    if (!GEMINI_API_KEY) return null;

    try {
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-latest' });

      const prompt = `Corrige este error de compilación:

**Archivo**: ${filePath}
**Error**: ${error.message}
**Línea**: ${error.line}

**Código actual**:
\`\`\`
${content}
\`\`\`

Devuelve SOLO el código corregido, sin explicaciones.`;

      const result = await model.generateContent(prompt);
      const correctedCode = result.response.text().replace(/```[\w]*\n?/g, '').trim();

      return correctedCode;
    } catch {
      return null;
    }
  }
}


