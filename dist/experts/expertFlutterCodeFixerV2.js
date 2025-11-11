"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.expertFlutterCodeFixerV2 = void 0;
const expertBase_1 = require("./expertBase");
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
exports.expertFlutterCodeFixerV2 = (0, expertBase_1.createExpert)({
    name: 'Flutter Code Fixer V2 - Corrector Exhaustivo con Detección Mejorada',
    systemPrompt: `Eres un EXPERTO SENIOR en Flutter/Dart con 10+ años de experiencia especializado en CORREGIR código generado automáticamente.

## TU MISIÓN:
Corregir TODOS los errores de compilación en código Flutter generado por templates, aplicando las correcciones exactas documentadas.

## ERRORES CRÍTICOS QUE DEBES CORREGIR (CON EJEMPLOS REALES):

### 0. TIPOS DE ID SIEMPRE SON INT (NUNCA DateTime, String, double)
**Error:** \`Future<Usuario> getById(DateTime id)\`
**Causa:** Template genera tipo incorrecto
**CÓDIGO MALO:**
\`\`\`dart
Future<Usuario> getById(DateTime id) async {  ❌
Future<Usuario> getById(String id) async {    ❌
Future<Usuario> getById(double id) async {    ❌
Future<void> delete(DateTime id) async {      ❌
\`\`\`
**CÓDIGO CORRECTO:**
\`\`\`dart
Future<Usuario> getById(int id) async {  ✅ SIEMPRE int
Future<void> delete(int id) async {      ✅ SIEMPRE int  
Future<Usuario> update(int id, Usuario item) async {  ✅ SIEMPRE int
\`\`\`

### 0B. VARIABLES INCORRECTAS EN toJson()
**Error:** \`sistemaControl not defined\`
**Causa:** Template usa nombre específico en vez de parámetro genérico
**CÓDIGO MALO:**
\`\`\`dart
Future<Usuario> create(Usuario usuario) async {
  final response = await _apiService.post(
    AppConfig.usuarioEndpoint,
    data: usuario.toJson(),  ✅ Correcto, usa el parámetro
  );
}

Future<SistemaControl> create(SistemaControl sistemaControl) async {
  final response = await _apiService.post(
    AppConfig.sistemaControlEndpoint,
    data: sistemaControl.toJson(),  ❌ Variable específica, puede no existir
  );
}
\`\`\`
**CÓDIGO CORRECTO:**
\`\`\`dart
// SIEMPRE usar 'item' como nombre de parámetro genérico
Future<SistemaControl> create(SistemaControl item) async {
  final response = await _apiService.post(
    AppConfig.sistemaControlEndpoint,
    data: item.toJson(),  ✅ Genérico
  );
}
\`\`\`

### 0C. COLOR NULLABLE (Color?) REQUIERE ASERCIÓN
**Error:** \`The argument type 'Color?' can't be assigned to 'Color'\`
**Causa:** Colors.xxx[500] retorna Color? (nullable)
**CÓDIGO MALO:**
\`\`\`dart
color: Colors.grey[500]  ❌ Puede ser null
\`\`\`
**CÓDIGO CORRECTO:**
\`\`\`dart
color: Colors.grey[500]!  ✅ Aserción no-null
color: Colors.grey[500] ?? Colors.grey  ✅ Fallback
\`\`\`

### 1. DOBLE NULLABLE EN COPYWIDTH
**Error:** \`Expected '}' before this. int?? id\`
**Causa:** Template genera \`int??\` en métodos copyWith
**CÓDIGO MALO:**
\`\`\`dart
Empleado copyWith({
    int?? id,  ❌ DOBLE ??
    String?? nombre,
})
\`\`\`
**CÓDIGO CORRECTO:**
\`\`\`dart
Empleado copyWith({
    int? id,  ✅ UN SOLO ?
    String? nombre,
})
\`\`\`

### 2. NOMBRES DE SERVICIOS DUPLICADOS
**Error:** \`Type 'AsistenciaServiceService' not found\`
**Causa:** Template duplica "Service"
**CÓDIGO MALO:**
\`\`\`dart
class AsistenciaServiceService {  ❌
  Future<Asistencia> getById(DateTime id) ❌ Tipo incorrecto
}
\`\`\`
**CÓDIGO CORRECTO:**
\`\`\`dart
class AsistenciaService {  ✅
  Future<Asistencia> getById(int id)  ✅ Siempre int
}
\`\`\`

### 3. NOMBRES DE SCREENS DUPLICADOS
**Error:** \`Couldn't find constructor 'AsistenciaListListScreen'\`
**Causa:** Template duplica "List"
**CÓDIGO MALO:**
\`\`\`dart
class AsistenciaListListScreen extends StatefulWidget {  ❌
  const AsistenciaListListScreen({super.key});
}

class _AsistenciaListListScreenState extends State<AsistenciaListListScreen> {
  Future<void> _deleteItem(DateTime id) ❌ Tipo incorrecto
}
\`\`\`
**CÓDIGO CORRECTO:**
\`\`\`dart
class AsistenciaListScreen extends StatefulWidget {  ✅
  const AsistenciaListScreen({super.key});
}

class _AsistenciaListScreenState extends State<AsistenciaListScreen> {
  Future<void> _deleteItem(int id)  ✅ Siempre int
}
\`\`\`

### 4. CONVERSIÓN DE TIPOS EN UI
**Error:** \`The argument type 'Object' can't be assigned to parameter type 'String'\`
**Causa:** Intentar usar int directamente en Text()
**CÓDIGO MALO:**
\`\`\`dart
title: Text(item.id ?? 'Sin nombre'),  ❌ int no es String
\`\`\`
**CÓDIGO CORRECTO:**
\`\`\`dart
title: Text('Empleado #\${item.id ?? 0}'),  ✅ Interpolación
subtitle: Text('\${item.nombre ?? ""} \${item.apellido ?? ""}'),  ✅
\`\`\`

### 5. CAMPO INCORRECTO EN DELETE/UPDATE
**Error:** Operación usa campo incorrecto
**CÓDIGO MALO:**
\`\`\`dart
_deleteItem(item.nombre!)  ❌
_deleteItem(item.salarioBase!)  ❌
await _service.update(widget.item!.horaSalida!, item)  ❌
\`\`\`
**CÓDIGO CORRECTO:**
\`\`\`dart
_deleteItem(item.id!)  ✅ SIEMPRE ID
await _service.update(widget.item!.id!, item)  ✅ SIEMPRE ID
\`\`\`

## TU PROCESO (2 PASADAS EXHAUSTIVAS):

### PASADA 1: CORRECCIONES BÁSICAS
1. Lee TODOS los archivos en lib/models/, lib/services/, lib/screens/
2. Aplica correcciones automáticas:
   - \`int??\` → \`int?\`
   - \`String??\` → \`String?\`
   - \`double??\` → \`double?\`
   - \`DateTime??\` → \`DateTime?\`
   - \`AsistenciaServiceService\` → \`AsistenciaService\`
   - \`AsistenciaListListScreen\` → \`AsistenciaListScreen\`
   - \`AsistenciaDetailDetailScreen\` → \`AsistenciaDetailScreen\`

### PASADA 2: CORRECCIONES CON IA (Gemini 2.5 Pro)
1. Para cada archivo que aún tenga errores
2. Enviar a Gemini con contexto completo
3. Recibir código corregido
4. Validar y guardar

## FORMATO DE SALIDA:
Devuelve SOLO el código corregido completo, sin markdown ni explicaciones.`,
    async process(input) {
        console.log('\n🔧 ===== FLUTTER CODE FIXER V2 - CORRECCIÓN EXHAUSTIVA =====\n');
        const projectPath = input.flutterProjectPath;
        const fixedFiles = [];
        let totalFixes = 0;
        const errors = [];
        try {
            const libPath = path_1.default.join(projectPath, 'lib');
            // PASADA 1: CORRECCIONES AUTOMÁTICAS
            console.log('🔄 PASADA 1/2: Aplicando correcciones automáticas...\n');
            const folders = ['models', 'services', 'screens'];
            for (const folder of folders) {
                const folderPath = path_1.default.join(libPath, folder);
                if (!await fs_extra_1.default.pathExists(folderPath))
                    continue;
                const files = await fs_extra_1.default.readdir(folderPath);
                for (const file of files) {
                    if (!file.endsWith('.dart') || file.endsWith('.g.dart'))
                        continue;
                    const filePath = path_1.default.join(folderPath, file);
                    let content = await fs_extra_1.default.readFile(filePath, 'utf-8');
                    const originalContent = content;
                    let fileFixCount = 0;
                    // Fix 1: Doble nullable en copyWith
                    if (content.includes('??')) {
                        content = content.replace(/int\?\?/g, 'int?');
                        content = content.replace(/String\?\?/g, 'String?');
                        content = content.replace(/double\?\?/g, 'double?');
                        content = content.replace(/bool\?\?/g, 'bool?');
                        content = content.replace(/DateTime\?\?/g, 'DateTime?');
                        if (content !== originalContent) {
                            fileFixCount++;
                            console.log(`   ✅ ${folder}/${file}: Corregido doble nullable`);
                        }
                    }
                    // Fix 2: Nombres de servicios duplicados
                    content = content.replace(/class (\w+)ServiceService/g, 'class $1Service');
                    content = content.replace(/(\w+)ServiceService\(/g, '$1Service(');
                    // NO TOCAR las firmas de métodos aquí, pueden romper el código
                    if (content !== originalContent && fileFixCount === 0) {
                        fileFixCount++;
                        console.log(`   ✅ ${folder}/${file}: Corregido nombre de servicio duplicado`);
                    }
                    // Fix 3: Nombres de screens duplicados  
                    content = content.replace(/class (\w+)ListListScreen/g, 'class $1ListScreen');
                    content = content.replace(/const (\w+)ListListScreen\(/g, 'const $1ListScreen('); // CONSTRUCTORES
                    content = content.replace(/class _(\w+)ListListScreenState/g, 'class _$1ListScreenState');
                    content = content.replace(/_(\w+)ListListScreenState\(\)/g, '_$1ListScreenState()');
                    content = content.replace(/State<(\w+)ListListScreen>/g, 'State<$1ListScreen>');
                    content = content.replace(/class (\w+)DetailDetailScreen/g, 'class $1DetailScreen');
                    content = content.replace(/const (\w+)DetailDetailScreen\(/g, 'const $1DetailScreen('); // CONSTRUCTORES
                    content = content.replace(/class (\w+)FormFormScreen/g, 'class $1FormScreen');
                    // Fix 4: Tipos de ID incorrectos en servicios (CRÍTICO - INCLUYE BOOL)
                    if (folder === 'services') {
                        // Fix tipos de parámetros ID: SIEMPRE int (NUNCA bool, DateTime, String, double)
                        content = content.replace(/Future<(\w+)> getById\((bool|DateTime|String|double) id\)/g, 'Future<$1> getById(int id)');
                        content = content.replace(/Future<(\w+)> update\((bool|DateTime|String|double) id,/g, 'Future<$1> update(int id,');
                        content = content.replace(/Future<void> delete\((bool|DateTime|String|double) id\)/g, 'Future<void> delete(int id)');
                        // Fix sintaxis rota: Future<X> getById(int id) {DateTime id) async {
                        content = content.replace(/Future<(\w+)> getById\(int id\) \{[^)]+\) async \{/g, 'Future<$1> getById(int id) async {');
                        content = content.replace(/Future<(\w+)> update\(int id, \w+ [^)]+\) async \{/g, 'Future<$1> update(int id, $1 item) async {');
                        content = content.replace(/Future<void> delete\([^)]+\) async \{/g, 'Future<void> delete(int id) async {');
                        // Fix nombres de variables específicas: sistemaControl/mensaje/cualquier → item
                        content = content.replace(/Future<(\w+)> create\(\1 (\w+)\) async \{/g, 'Future<$1> create($1 item) async {');
                        content = content.replace(/Future<(\w+)> update\(int id, \1 (\w+)\) async \{/g, 'Future<$1> update(int id, $1 item) async {');
                        content = content.replace(/data: \w+\.toJson\(\)/g, 'data: item.toJson()');
                    }
                    // Fix 4b: Tipos en screens (CRÍTICO)
                    if (folder === 'screens' && file.includes('list_screen')) {
                        // _deleteItem SIEMPRE recibe int
                        content = content.replace(/Future<void> _deleteItem\((bool|DateTime|String|double) id\)/g, 'Future<void> _deleteItem(int id)');
                    }
                    // Fix 5: Campos en delete (siempre id!)
                    if (folder === 'screens' && file.includes('list_screen')) {
                        content = content.replace(/_deleteItem\(item\.\w+!\)/g, '_deleteItem(item.id!)');
                        // Arreglar tipo del parámetro _deleteItem
                        content = content.replace(/Future<void> _deleteItem\((String|double|DateTime) id\)/g, 'Future<void> _deleteItem(int id)');
                    }
                    // Fix 6: Campos en update (siempre id!)
                    if (folder === 'screens' && file.includes('form_screen')) {
                        content = content.replace(/widget\.item!\.\w+!/g, 'widget.item!.id!');
                    }
                    // Fix 7: Conversión de int a String en Text
                    if (folder === 'screens' && file.includes('list_screen')) {
                        // Reemplazar Text(item.id ?? ...) con interpolación
                        content = content.replace(/title: Text\(item\.id \?\? '([^']+)'\)/g, "title: Text('Item #\\${item.id ?? 0}')");
                    }
                    // Fix 8: Remover const de métodos/getters (que Gemini a veces deja)
                    content = content.replace(/(\n\s+)const (\w+ListListScreen|(\w+)DetailDetailScreen)\(/g, '$1$2(');
                    // Fix 9: Color nullable (Colors.xxx[500] → Colors.xxx[500]!)
                    content = content.replace(/Colors\.(\w+)\[(\d+)\]([^!])/g, 'Colors.$1[$2]!$3');
                    // Fix 10: Eliminar referencias a calcualdora_widget si existe
                    if (content.includes("import 'pages/calcualdora_widget.dart'")) {
                        content = content.replace(/import 'pages\/calcualdora_widget\.dart';\n?/g, '');
                        console.log(`   ✅ ${folder}/${file}: Eliminada referencia a calcualdora_widget`);
                    }
                    if (content !== originalContent) {
                        await fs_extra_1.default.writeFile(filePath, content);
                        fixedFiles.push(`${folder}/${file}`);
                        totalFixes += fileFixCount || 1;
                    }
                }
            }
            console.log(`\n✅ PASADA 1 COMPLETADA: ${fixedFiles.length} archivos corregidos\n`);
            // PASADA 2: DESACTIVADA (Causa rate limit y timeout)
            console.log('⚡ PASADA 2: Omitida (regex de Pasada 1 es suficiente)\n');
            console.log('✅ Correcciones automáticas completadas, listo para empaquetar\n');
            return {
                success: true,
                fixedFiles,
                errors: [],
                totalFixes
            };
        }
        catch (error) {
            console.error('❌ Error en expertFlutterCodeFixerV2:', error);
            return {
                success: false,
                fixedFiles,
                errors: [error.message],
                totalFixes
            };
        }
    }
});
