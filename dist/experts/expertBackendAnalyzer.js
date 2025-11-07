"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.expertBackendAnalyzer = void 0;
const expertBase_1 = require("./expertBase");
const generative_ai_1 = require("@google/generative-ai");
const adm_zip_1 = __importDefault(require("adm-zip"));
const path = __importStar(require("path"));
// Funciones auxiliares
function mapJavaToDart(javaType) {
    const typeMap = {
        'String': 'String',
        'Long': 'int',
        'Integer': 'int',
        'Double': 'double',
        'Float': 'double',
        'Boolean': 'bool',
        'LocalDate': 'DateTime',
        'LocalDateTime': 'DateTime',
        'Date': 'DateTime',
        'BigDecimal': 'double'
    };
    return typeMap[javaType] || 'dynamic';
}
function toSnakeCase(str) {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`).replace(/^_/, '');
}
function toKebabCase(str) {
    return str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`).replace(/^-/, '');
}
function quickAnalysis(entityFiles, controllerFiles, applicationProperties, hasSecurityConfig, pomXml) {
    const entities = [];
    const endpoints = [];
    // Analizar entidades
    for (const file of entityFiles) {
        const entityName = path.basename(file.name, '.java');
        const attributes = [];
        let idField = 'id';
        let idType = 'Long';
        // Extraer atributos con regex
        const fieldPattern = /private\s+(\w+(?:<[^>]+>)?)\s+(\w+);/g;
        let match;
        while ((match = fieldPattern.exec(file.content)) !== null) {
            const javaType = match[1];
            const name = match[2];
            const isId = file.content.includes(`@Id`) && file.content.indexOf(`@Id`) < file.content.indexOf(name);
            if (isId) {
                idField = name;
                idType = javaType;
            }
            attributes.push({
                name,
                type: javaType,
                dartType: mapJavaToDart(javaType),
                isNullable: !file.content.includes(`@Column(nullable = false)`),
                isId,
                isUnique: file.content.includes(`@Column(unique = true)`),
                jsonName: toSnakeCase(name)
            });
        }
        entities.push({
            name: entityName,
            tableName: toSnakeCase(entityName),
            attributes,
            hasId: true,
            idType,
            idField,
            relationships: []
        });
    }
    // Generar endpoints básicos para cada entidad
    for (const entity of entities) {
        const basePath = `/api/${toKebabCase(entity.name)}s`;
        endpoints.push({ path: basePath, method: 'GET', entityName: entity.name, description: `List all ${entity.name}` }, { path: `${basePath}/{id}`, method: 'GET', entityName: entity.name, description: `Get ${entity.name} by ID` }, { path: basePath, method: 'POST', entityName: entity.name, description: `Create ${entity.name}` }, { path: `${basePath}/{id}`, method: 'PUT', entityName: entity.name, description: `Update ${entity.name}` }, { path: `${basePath}/{id}`, method: 'DELETE', entityName: entity.name, description: `Delete ${entity.name}` });
    }
    return {
        baseUrl: 'http://localhost:8080',
        projectName: 'SpringBootApp',
        packageName: 'com.example.demo',
        databaseType: applicationProperties.includes('h2') ? 'h2' : 'postgresql',
        hasAuth: false,
        hasSecurity: hasSecurityConfig,
        entities,
        endpoints
    };
}
exports.expertBackendAnalyzer = (0, expertBase_1.createExpert)({
    name: 'Backend Analyzer',
    systemPrompt: `Eres un experto en análisis de código Spring Boot. Tu tarea es analizar un proyecto Spring Boot generado y extraer TODA la información estructural necesaria para generar un frontend Flutter compatible.

**Tu análisis DEBE incluir:**

1. **Entidades JPA:**
   - Nombre de la clase (PascalCase)
   - Nombre de la tabla (snake_case)
   - Todos los atributos con:
     * Nombre del campo
     * Tipo Java (String, Integer, Long, Boolean, LocalDateTime, etc.)
     * Si es nullable (@Column(nullable = false))
     * Si es único (@Column(unique = true))
     * Si es el ID (@Id)
     * Nombre JSON (para serialización, generalmente snake_case)
   - Relaciones (@OneToMany, @ManyToOne, @OneToOne, @ManyToMany)

2. **Endpoints REST:**
   - Path completo (ej: /api/users)
   - Método HTTP (GET, POST, PUT, DELETE)
   - Entidad relacionada
   - Descripción del endpoint

3. **Configuración:**
   - Base URL (ej: http://localhost:8080)
   - ¿Tiene autenticación JWT?
   - ¿Tiene Spring Security?
   - Tipo de base de datos
   - Nombre del paquete
   - Nombre del proyecto

**FORMATO DE SALIDA (JSON):**
\`\`\`json
{
  "baseUrl": "http://localhost:8080",
  "projectName": "MyProject",
  "packageName": "com.example.myproject",
  "databaseType": "h2",
  "hasAuth": false,
  "hasSecurity": false,
  "entities": [
    {
      "name": "User",
      "tableName": "users",
      "hasId": true,
      "idField": "id",
      "idType": "Long",
      "attributes": [
        {
          "name": "id",
          "type": "Long",
          "dartType": "int",
          "isNullable": false,
          "isId": true,
          "isUnique": true,
          "jsonName": "id"
        },
        {
          "name": "userName",
          "type": "String",
          "dartType": "String",
          "isNullable": false,
          "isId": false,
          "isUnique": true,
          "jsonName": "user_name"
        }
      ],
      "relationships": [
        {
          "type": "OneToMany",
          "targetEntity": "Order",
          "mappedBy": "user"
        }
      ]
    }
  ],
  "endpoints": [
    {
      "path": "/api/users",
      "method": "GET",
      "entityName": "User",
      "description": "Obtener todos los usuarios"
    },
    {
      "path": "/api/users",
      "method": "POST",
      "entityName": "User",
      "description": "Crear un nuevo usuario"
    }
  ]
}
\`\`\`

**REGLAS CRÍTICAS:**
1. Analiza TODOS los archivos Entity.java para encontrar entidades
2. Analiza TODOS los archivos Controller.java para encontrar endpoints
3. Los tipos Java deben mapearse correctamente a Dart:
   - String → String
   - Integer/Long → int
   - Double/Float → double
   - Boolean → bool
   - LocalDateTime/Date → DateTime
4. Detecta si hay SecurityConfig.java (hasAuth = true)
5. Lee application.properties para URL y tipo de DB
6. Si no encuentras algo, NO lo inventes - devuelve valores por defecto

**RESPONDE SOLO CON JSON, SIN EXPLICACIONES.**`,
    async process(input) {
        console.log('🔍 Analizando backend Spring Boot...');
        try {
            // 1. Extraer archivos del ZIP
            const zip = new adm_zip_1.default(input.springBootZip);
            const zipEntries = zip.getEntries();
            // 2. Extraer archivos relevantes
            const entityFiles = [];
            const controllerFiles = [];
            let applicationProperties = '';
            let hasSecurityConfig = false;
            let pomXml = '';
            for (const entry of zipEntries) {
                const fileName = entry.entryName;
                if (fileName.includes('/entity/') && fileName.endsWith('.java')) {
                    entityFiles.push({
                        name: fileName,
                        content: entry.getData().toString('utf8')
                    });
                }
                else if (fileName.includes('/controller/') && fileName.endsWith('.java')) {
                    controllerFiles.push({
                        name: fileName,
                        content: entry.getData().toString('utf8')
                    });
                }
                else if (fileName.endsWith('application.properties')) {
                    applicationProperties = entry.getData().toString('utf8');
                }
                else if (fileName.includes('SecurityConfig.java')) {
                    hasSecurityConfig = true;
                }
                else if (fileName.endsWith('pom.xml')) {
                    pomXml = entry.getData().toString('utf8');
                }
            }
            console.log(`📁 Archivos encontrados: ${entityFiles.length} entidades, ${controllerFiles.length} controladores`);
            // 3. Análisis sin IA primero (más rápido y confiable)
            const analysis = quickAnalysis(entityFiles, controllerFiles, applicationProperties, hasSecurityConfig, pomXml);
            console.log(`✅ Análisis rápido completado: ${analysis.entities.length} entidades`);
            return analysis;
        }
        catch (error) {
            console.error('❌ Error al analizar backend:', error);
            throw new Error(`Error al analizar backend: ${error.message}`);
        }
    }
});
// Método de análisis rápido sin IA (basado en regex y parsing simple)
exports.expertBackendAnalyzer.quickAnalysis = function (entityFiles, controllerFiles, applicationProperties, hasSecurityConfig, pomXml) {
    const entities = [];
    const endpoints = [];
    // Parsear entidades
    for (const file of entityFiles) {
        try {
            const entity = this.parseEntity(file.content);
            if (entity) {
                entities.push(entity);
            }
        }
        catch (error) {
            console.warn(`⚠️  Error parseando entidad ${file.name}:`, error);
        }
    }
    // Parsear controladores para endpoints
    for (const file of controllerFiles) {
        try {
            const fileEndpoints = this.parseController(file.content, entities);
            endpoints.push(...fileEndpoints);
        }
        catch (error) {
            console.warn(`⚠️  Error parseando controlador ${file.name}:`, error);
        }
    }
    // Extraer configuración
    const baseUrl = this.extractBaseUrl(applicationProperties);
    const databaseType = this.extractDatabaseType(applicationProperties);
    const packageName = this.extractPackageName(entityFiles[0]?.content || '');
    const projectName = this.extractProjectName(pomXml);
    return {
        baseUrl,
        projectName,
        packageName,
        databaseType,
        hasAuth: hasSecurityConfig,
        hasSecurity: hasSecurityConfig,
        entities,
        endpoints
    };
};
// Parsear entidad Java
exports.expertBackendAnalyzer.parseEntity = function (content) {
    // Extraer nombre de clase
    const classMatch = content.match(/public\s+class\s+(\w+)/);
    if (!classMatch)
        return null;
    const className = classMatch[1];
    // Extraer nombre de tabla
    const tableMatch = content.match(/@Table\s*\(\s*name\s*=\s*"([^"]+)"/);
    const tableName = tableMatch ? tableMatch[1] : className.toLowerCase() + 's';
    // Extraer atributos
    const attributes = [];
    // Regex para campos
    const fieldRegex = /@Column[^}]*?\n\s*(?:@\w+[^}]*?\n\s*)*private\s+(\w+(?:<[^>]+>)?)\s+(\w+);/g;
    let fieldMatch;
    while ((fieldMatch = fieldRegex.exec(content)) !== null) {
        const javaType = fieldMatch[1];
        const fieldName = fieldMatch[2];
        // Verificar si es ID
        const beforeField = content.substring(Math.max(0, fieldMatch.index - 200), fieldMatch.index);
        const isId = beforeField.includes('@Id');
        const isUnique = beforeField.includes('unique = true') || beforeField.includes('unique=true');
        const isNullable = !beforeField.includes('nullable = false') && !beforeField.includes('nullable=false');
        attributes.push({
            name: fieldName,
            type: javaType.replace(/<.*>/, ''), // Limpiar genéricos
            dartType: this.mapJavaToDart(javaType),
            isNullable: isNullable && !isId,
            isId,
            isUnique,
            jsonName: this.toSnakeCase(fieldName)
        });
    }
    // Buscar ID si no se encontró
    if (!attributes.some(a => a.isId)) {
        const idMatch = content.match(/@Id\s+@GeneratedValue[^}]*?\n\s*(?:@\w+[^}]*?\n\s*)*private\s+(\w+)\s+(\w+);/);
        if (idMatch) {
            attributes.unshift({
                name: idMatch[2],
                type: idMatch[1],
                dartType: this.mapJavaToDart(idMatch[1]),
                isNullable: false,
                isId: true,
                isUnique: true,
                jsonName: this.toSnakeCase(idMatch[2])
            });
        }
    }
    const idAttribute = attributes.find(a => a.isId);
    // Extraer relaciones
    const relationships = [];
    const relationshipRegex = /@(OneToMany|ManyToOne|OneToOne|ManyToMany)[^}]*?private\s+(?:List<)?(\w+)>?\s+\w+/g;
    let relMatch;
    while ((relMatch = relationshipRegex.exec(content)) !== null) {
        const relType = relMatch[1];
        const targetEntity = relMatch[2];
        const beforeRel = content.substring(Math.max(0, relMatch.index - 100), relMatch.index);
        const mappedByMatch = beforeRel.match(/mappedBy\s*=\s*"([^"]+)"/);
        relationships.push({
            type: relType,
            targetEntity,
            mappedBy: mappedByMatch ? mappedByMatch[1] : undefined
        });
    }
    return {
        name: className,
        tableName,
        attributes,
        hasId: !!idAttribute,
        idField: idAttribute?.name || 'id',
        idType: idAttribute?.type || 'Long',
        relationships
    };
};
// Parsear controlador
exports.expertBackendAnalyzer.parseController = function (content, entities) {
    const endpoints = [];
    // Extraer base path del controlador
    const basePathMatch = content.match(/@RequestMapping\s*\(\s*"([^"]+)"/);
    const basePath = basePathMatch ? basePathMatch[1] : '';
    // Detectar entidad relacionada
    let entityName = '';
    for (const entity of entities) {
        if (content.includes(entity.name + 'Service') || content.includes(entity.name + 'DTO')) {
            entityName = entity.name;
            break;
        }
    }
    // Parsear endpoints
    const methodRegex = /@(GetMapping|PostMapping|PutMapping|DeleteMapping|RequestMapping)\s*(?:\(\s*"([^"]*)"\s*\))?[^{]*?public\s+\w+[^{]*?\{/g;
    let methodMatch;
    while ((methodMatch = methodRegex.exec(content)) !== null) {
        const annotation = methodMatch[1];
        const path = methodMatch[2] || '';
        let method = 'GET';
        if (annotation.includes('Post'))
            method = 'POST';
        else if (annotation.includes('Put'))
            method = 'PUT';
        else if (annotation.includes('Delete'))
            method = 'DELETE';
        const fullPath = basePath + path;
        let description = `${method} ${fullPath}`;
        if (method === 'GET' && !path)
            description = `Obtener todos los ${entityName}s`;
        else if (method === 'GET' && path)
            description = `Obtener ${entityName} por ID`;
        else if (method === 'POST')
            description = `Crear ${entityName}`;
        else if (method === 'PUT')
            description = `Actualizar ${entityName}`;
        else if (method === 'DELETE')
            description = `Eliminar ${entityName}`;
        endpoints.push({
            path: fullPath,
            method,
            entityName,
            description
        });
    }
    return endpoints;
};
// Utilidades
exports.expertBackendAnalyzer.mapJavaToDart = function (javaType) {
    const typeMap = {
        'String': 'String',
        'Integer': 'int',
        'Long': 'int',
        'Double': 'double',
        'Float': 'double',
        'Boolean': 'bool',
        'LocalDateTime': 'DateTime',
        'Date': 'DateTime',
        'BigDecimal': 'double'
    };
    return typeMap[javaType] || 'String';
};
exports.expertBackendAnalyzer.toSnakeCase = function (str) {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`).replace(/^_/, '');
};
exports.expertBackendAnalyzer.extractBaseUrl = function (properties) {
    const portMatch = properties.match(/server\.port\s*=\s*(\d+)/);
    const port = portMatch ? portMatch[1] : '8080';
    return `http://localhost:${port}`;
};
exports.expertBackendAnalyzer.extractDatabaseType = function (properties) {
    if (properties.includes('h2'))
        return 'h2';
    if (properties.includes('postgresql'))
        return 'postgresql';
    if (properties.includes('mysql'))
        return 'mysql';
    return 'h2';
};
exports.expertBackendAnalyzer.extractPackageName = function (content) {
    const packageMatch = content.match(/package\s+([\w.]+);/);
    return packageMatch ? packageMatch[1] : 'com.example.app';
};
exports.expertBackendAnalyzer.extractProjectName = function (pomXml) {
    const artifactMatch = pomXml.match(/<artifactId>([^<]+)<\/artifactId>/);
    return artifactMatch ? artifactMatch[1] : 'MyProject';
};
// Análisis profundo con IA (opcional, para casos complejos)
exports.expertBackendAnalyzer.deepAnalysisWithAI = async function (entityFiles, controllerFiles, quickAnalysis) {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const genAI = new generative_ai_1.GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash-latest',
        generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 8192,
        },
        safetySettings: [
            { category: generative_ai_1.HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE },
            { category: generative_ai_1.HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE },
            { category: generative_ai_1.HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE },
            { category: generative_ai_1.HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE },
        ]
    });
    // Crear prompt con archivos relevantes (limitar tamaño)
    const entitiesToAnalyze = entityFiles.slice(0, 5).map(f => f.content).join('\n\n---\n\n');
    const controllersToAnalyze = controllerFiles.slice(0, 3).map(f => f.content).join('\n\n---\n\n');
    const prompt = `${exports.expertBackendAnalyzer.systemPrompt}

**ANÁLISIS RÁPIDO (Base):**
${JSON.stringify(quickAnalysis, null, 2)}

**ARCHIVOS ENTITY:**
${entitiesToAnalyze}

**ARCHIVOS CONTROLLER:**
${controllersToAnalyze}

Refina y completa el análisis. Responde SOLO con JSON:`;
    const result = await model.generateContent(prompt);
    const response = result.response;
    let text = response.text();
    // Limpiar respuesta
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    try {
        const aiResult = JSON.parse(text);
        return aiResult;
    }
    catch (error) {
        console.warn('⚠️  IA no devolvió JSON válido, usando análisis rápido');
        return quickAnalysis;
    }
};
