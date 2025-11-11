"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateFlutterOnly = exports.generateFullProject = exports.generateSpringBootFromImage = exports.editDiagramWithAI = exports.analyzeImageToBackend = exports.convertMermaid = exports.orchestrateAIRequest = exports.generateDiagramFromText = exports.generateSpringBootWithTemplates = exports.generateSpringBootFromUML = exports.auditCode = exports.generateAIContent = void 0;
const generative_ai_1 = require("@google/generative-ai");
// Importar el nuevo experto
const expertAuditor_1 = require("../experts/expertAuditor"); // Importar el experto auditor
const expertUMLToSpringBoot_1 = require("../experts/expertUMLToSpringBoot");
// import { expertSpringBootAppGen } from '../experts/expertSpringBootAppGen'; // Eliminado - usar plantillas
const expertSpringBootTemplate_1 = require("../experts/expertSpringBootTemplate");
const expertDiagramGenerator_1 = require("../experts/expertDiagramGenerator");
const expertOrchestrator_1 = require("../experts/expertOrchestrator");
const expertMermaid_1 = require("../experts/expertMermaid");
const expertImageToBackend_1 = require("../experts/expertImageToBackend");
const expertDiagramEditor_1 = require("../experts/expertDiagramEditor"); // Nuevo: editor de diagramas con IA
const expertImageToSpringBoot_1 = require("../experts/expertImageToSpringBoot"); // Nuevo: imagen a Spring Boot directo
const expertFlutterGenerator_1 = require("../experts/expertFlutterGenerator"); // Nuevo: generador Flutter
const umlParser_1 = require("../utils/umlParser");
const CodeValidator_1 = require("../validators/CodeValidator");
const archiver_1 = __importDefault(require("archiver"));
const adm_zip_1 = __importDefault(require("adm-zip"));
const path_1 = __importDefault(require("path"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const generateAIContent = async (req, res) => {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash'; // Modelo rápido por defecto
    console.log('DEBUG: Entrando a generateAIContent');
    console.log('DEBUG: GEMINI_API_KEY leída:', GEMINI_API_KEY ? '*****' : 'NO CONFIGURADA');
    console.log('DEBUG: GEMINI_MODEL leída:', GEMINI_MODEL);
    if (!GEMINI_API_KEY) {
        return res.status(500).json({ error: 'Servicio de Gemini no disponible: GEMINI_API_KEY no configurada.' });
    }
    const genAI = new generative_ai_1.GoogleGenerativeAI(GEMINI_API_KEY);
    const { prompt, image } = req.body;
    if (!prompt && !image) {
        return res.status(400).json({ error: 'Se requiere al menos un campo: "prompt" o "image".' });
    }
    try {
        const generationConfig = {
            temperature: 0.7,
            topK: 1,
            topP: 1,
            maxOutputTokens: 2048,
        };
        const safetySettings = [
            {
                category: generative_ai_1.HarmCategory.HARM_CATEGORY_HARASSMENT,
                threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE,
            },
            {
                category: generative_ai_1.HarmCategory.HARM_CATEGORY_HATE_SPEECH,
                threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE,
            },
            {
                category: generative_ai_1.HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
                threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE,
            },
            {
                category: generative_ai_1.HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
                threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE,
            },
        ];
        const model = genAI.getGenerativeModel({ model: GEMINI_MODEL, generationConfig, safetySettings });
        let result, response, text;
        if (image) {
            // Si se recibe imagen, se usa el método multimodal
            // NOTA: Se actualiza a gemini-1.5-flash ya que gemini-pro-vision está deprecado
            const visionModel = genAI.getGenerativeModel({ model: 'gemini-2.5-pro-preview-03-25', generationConfig, safetySettings });
            result = await visionModel.generateContent({
                contents: [{
                        role: 'user',
                        parts: [
                            ...(prompt ? [{ text: prompt }] : []),
                            { inlineData: { data: image, mimeType: 'image/png' } }
                        ]
                    }]
            });
            response = result.response;
            text = response.text();
        }
        else {
            // Solo texto
            result = await model.generateContent(prompt);
            response = result.response;
            text = response.text();
        }
        res.json({ generatedText: text });
    }
    catch (error) {
        console.error('Error al generar contenido con Gemini:', error);
        res.status(500).json({ error: 'Error al generar contenido con Gemini', details: error.message });
    }
};
exports.generateAIContent = generateAIContent;
// Nuevo endpoint para el experto auditor de código
const auditCode = async (req, res) => {
    const { code, context, focusAreas } = req.body;
    if (!code) {
        return res.status(400).json({ error: 'El campo "code" es requerido.' });
    }
    try {
        const auditResult = await expertAuditor_1.expertAuditor.process({
            code,
            context: context || '',
            focusAreas: focusAreas || []
        });
        res.json({ auditResult });
    }
    catch (error) {
        console.error('Error en el controlador auditCode:', error);
        res.status(500).json({ error: 'Error al auditar el código', details: error.message });
    }
};
exports.auditCode = auditCode;
// Nuevo endpoint para generar código Spring Boot desde UML
const generateSpringBootFromUML = async (req, res) => {
    const { umlDiagram, config } = req.body;
    if (!umlDiagram) {
        return res.status(400).json({ error: 'El campo "umlDiagram" es requerido.' });
    }
    try {
        // Parsear y validar el diagrama UML
        const parsedDiagram = umlParser_1.UMLParser.parseDiagram(umlDiagram);
        // Generar código Spring Boot
        const result = await expertUMLToSpringBoot_1.expertUMLToSpringBoot.process({
            umlDiagram: parsedDiagram,
            config: config || {}
        });
        if (result.error) {
            return res.status(500).json({ error: result.error });
        }
        res.json({ springBootCode: result.springBootCode });
    }
    catch (error) {
        console.error('Error en el controlador generateSpringBootFromUML:', error);
        res.status(500).json({ error: 'Error al generar código Spring Boot', details: error.message });
    }
};
exports.generateSpringBootFromUML = generateSpringBootFromUML;
// Endpoint eliminado - usar generateSpringBootWithTemplates en su lugar
// Nuevo endpoint para generar aplicación Spring Boot con PLANTILLAS (sin IA)
const generateSpringBootWithTemplates = async (req, res) => {
    const { umlDiagram, config } = req.body;
    console.log('DEBUG: Datos recibidos en generateSpringBootWithTemplates:');
    console.log('umlDiagram:', JSON.stringify(umlDiagram, null, 2));
    console.log('config:', JSON.stringify(config, null, 2));
    if (!umlDiagram) {
        return res.status(400).json({ error: 'El campo "umlDiagram" es requerido.' });
    }
    try {
        // Parsear y validar el diagrama UML
        const parsedDiagram = umlParser_1.UMLParser.parseDiagram(umlDiagram);
        // Generar aplicación Spring Boot completa con PLANTILLAS
        const result = await expertSpringBootTemplate_1.expertSpringBootTemplate.process({
            umlDiagram: parsedDiagram,
            config: config || {}
        });
        if (result instanceof Buffer) {
            const projectName = config?.projectName || parsedDiagram.metadata?.projectName || 'spring-boot-app';
            const fileName = `${projectName}_template_${Date.now()}.zip`;
            res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);
            res.setHeader('Content-Type', 'application/zip');
            res.send(result);
        }
        else {
            console.error('expertSpringBootTemplate devolvió un string en lugar de un Buffer:', result);
            res.status(500).json({ error: 'Error al generar el archivo ZIP con plantillas. Formato de respuesta inesperado.' });
        }
    }
    catch (error) {
        console.error('Error en el controlador generateSpringBootWithTemplates:', error);
        res.status(500).json({ error: 'Error al generar el archivo ZIP con plantillas', details: error.message });
    }
};
exports.generateSpringBootWithTemplates = generateSpringBootWithTemplates;
// Endpoint para generar diagrama UML desde texto
const generateDiagramFromText = async (req, res) => {
    const { prompt, style } = req.body;
    if (!prompt) {
        return res.status(400).json({ error: 'El campo "prompt" es requerido.' });
    }
    try {
        const result = await expertDiagramGenerator_1.expertDiagramGenerator.process({
            prompt,
            style: style || 'class'
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en generateDiagramFromText:', error);
        res.status(500).json({ error: 'Error al generar diagrama', details: error.message });
    }
};
exports.generateDiagramFromText = generateDiagramFromText;
// Endpoint para el orquestador de IA
const orchestrateAIRequest = async (req, res) => {
    const { query, context } = req.body;
    if (!query) {
        return res.status(400).json({ error: 'El campo "query" es requerido.' });
    }
    try {
        const result = await expertOrchestrator_1.expertOrchestrator.process({
            query,
            context: context || {}
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en orchestrateAIRequest:', error);
        res.status(500).json({ error: 'Error al procesar solicitud', details: error.message });
    }
};
exports.orchestrateAIRequest = orchestrateAIRequest;
// Endpoint para convertir a/desde Mermaid
const convertMermaid = async (req, res) => {
    const { action, diagramData, mermaidCode } = req.body;
    if (!action || (action !== 'toMermaid' && action !== 'fromMermaid')) {
        return res.status(400).json({ error: 'El campo "action" debe ser "toMermaid" o "fromMermaid".' });
    }
    if (action === 'toMermaid' && !diagramData) {
        return res.status(400).json({ error: 'Se requiere "diagramData" para convertir a Mermaid.' });
    }
    if (action === 'fromMermaid' && !mermaidCode) {
        return res.status(400).json({ error: 'Se requiere "mermaidCode" para convertir desde Mermaid.' });
    }
    try {
        const result = await expertMermaid_1.expertMermaid.process({
            action,
            diagramData,
            mermaidCode
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en convertMermaid:', error);
        res.status(500).json({ error: 'Error al convertir Mermaid', details: error.message });
    }
};
exports.convertMermaid = convertMermaid;
// Endpoint para analizar imagen y generar backend
const analyzeImageToBackend = async (req, res) => {
    const { imageBase64, mimeType } = req.body;
    if (!imageBase64) {
        return res.status(400).json({ error: 'El campo "imageBase64" es requerido.' });
    }
    try {
        const result = await expertImageToBackend_1.expertImageToBackend.process({
            imageBase64,
            mimeType: mimeType || 'image/png'
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en analyzeImageToBackend:', error);
        res.status(500).json({ error: 'Error al analizar imagen', details: error.message });
    }
};
exports.analyzeImageToBackend = analyzeImageToBackend;
// Endpoint para editar diagrama con IA
const editDiagramWithAI = async (req, res) => {
    const { currentDiagram, instruction, context } = req.body;
    if (!currentDiagram) {
        return res.status(400).json({ error: 'El campo "currentDiagram" es requerido.' });
    }
    if (!instruction) {
        return res.status(400).json({ error: 'El campo "instruction" es requerido.' });
    }
    try {
        const result = await expertDiagramEditor_1.expertDiagramEditor.process({
            currentDiagram,
            instruction,
            context: context || {}
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error en editDiagramWithAI:', error);
        res.status(500).json({ error: 'Error al editar diagrama con IA', details: error.message });
    }
};
exports.editDiagramWithAI = editDiagramWithAI;
// Endpoint para generar Spring Boot directamente desde imagen
const generateSpringBootFromImage = async (req, res) => {
    const { imageBase64, mimeType, config } = req.body;
    if (!imageBase64) {
        return res.status(400).json({ error: 'El campo "imageBase64" es requerido.' });
    }
    try {
        console.log('🖼️  Recibiendo imagen para generar Spring Boot...');
        const result = await expertImageToSpringBoot_1.expertImageToSpringBoot.process({
            imageBase64,
            mimeType: mimeType || 'image/png',
            config: config || {}
        });
        if (result.error) {
            return res.status(500).json({
                error: result.error,
                details: result.description
            });
        }
        if (result.zipBuffer) {
            const projectName = config?.artifactId || 'uml-project';
            const fileName = `${projectName}_from_image_${Date.now()}.zip`;
            res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);
            res.setHeader('Content-Type', 'application/zip');
            res.send(result.zipBuffer);
        }
        else {
            res.status(500).json({
                error: 'No se pudo generar el ZIP',
                details: result.description
            });
        }
    }
    catch (error) {
        console.error('Error en generateSpringBootFromImage:', error);
        res.status(500).json({
            error: 'Error al procesar imagen y generar Spring Boot',
            details: error.message
        });
    }
};
exports.generateSpringBootFromImage = generateSpringBootFromImage;
// ==================== NUEVO: GENERACIÓN DE PROYECTO COMPLETO ====================
/**
 * Endpoint principal para generar proyecto completo (Backend + Frontend)
 * Este es el flujo más importante del sistema
 */
const generateFullProject = async (req, res) => {
    const { umlDiagram, config } = req.body;
    console.log('🚀 ===== INICIO DE GENERACIÓN DE PROYECTO COMPLETO =====');
    if (!umlDiagram) {
        return res.status(400).json({ error: 'El campo "umlDiagram" es requerido.' });
    }
    try {
        const startTime = Date.now();
        // Sanitizar nombre del proyecto (remover caracteres inválidos para Java)
        const sanitizedProjectName = (config?.projectName || 'MyApp')
            .replace(/[^a-zA-Z0-9]/g, '') // Solo letras y números
            .replace(/^[0-9]/, 'App$&') // Si empieza con número, agregar 'App'
            || 'MyApp';
        console.log(`📝 Nombre del proyecto sanitizado: ${sanitizedProjectName}`);
        // 1. Parsear y validar el diagrama UML
        console.log('📊 Paso 1/6: Parseando diagrama UML...');
        const parsedDiagram = umlParser_1.UMLParser.parseDiagram(umlDiagram);
        console.log(`✅ Diagrama UML validado: ${parsedDiagram.classes.length} clases`);
        // 2. Generar Backend Spring Boot con PLANTILLAS
        console.log('⚙️  Paso 2/6: Generando Backend Spring Boot...');
        const backendConfig = {
            packageName: config?.packageName || 'com.example.app',
            projectName: sanitizedProjectName,
            databaseType: config?.databaseType || 'postgresql', // ← CAMBIADO: PostgreSQL por defecto
            includeSwagger: config?.includeSwagger !== false, // ← CAMBIADO: Swagger por defecto
            includeSecurity: config?.includeSecurity || false
        };
        const backendZip = await expertSpringBootTemplate_1.expertSpringBootTemplate.process({
            umlDiagram: parsedDiagram,
            config: backendConfig
        });
        if (!(backendZip instanceof Buffer)) {
            throw new Error('El backend no se generó correctamente (no es un Buffer)');
        }
        console.log(`✅ Backend generado: ${(backendZip.length / 1024 / 1024).toFixed(2)} MB`);
        // 3. Generar Frontend Flutter
        console.log('🎨 Paso 3/6: Generando Frontend Flutter...');
        // Sanitizar nombre para Flutter (solo minúsculas, números y guiones bajos)
        const sanitizedFlutterName = (config?.flutterProjectName || sanitizedProjectName)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '_') // Reemplazar cualquier cosa que no sea letra/número con _
            .replace(/^[0-9]/, 'app_$&') // Si empieza con número, agregar app_
            .replace(/_+/g, '_') // Reemplazar múltiples _ con uno solo
            .replace(/^_|_$/g, '') // Remover _ al inicio o final
            || 'my_app';
        console.log(`📱 Nombre del proyecto Flutter: ${sanitizedFlutterName}`);
        const frontendZip = await expertFlutterGenerator_1.expertFlutterGenerator.process({
            springBootZip: backendZip,
            config: {
                projectName: sanitizedFlutterName,
                appName: config?.flutterAppName || config?.projectName || 'Mi App',
                packageName: config?.packageName || 'com.example.app',
                includeAuth: config?.includeSecurity || config?.includeAuth || false
            }
        });
        if (!(frontendZip instanceof Buffer)) {
            throw new Error('El frontend no se generó correctamente (no es un Buffer)');
        }
        console.log(`✅ Frontend generado: ${(frontendZip.length / 1024 / 1024).toFixed(2)} MB`);
        // 3.5. Validación y compilación automática (CRÍTICO)
        if (config?.skipValidation !== true) {
            console.log('🔍 Paso 3.5/6: Validando y compilando proyectos...');
            // Extraer y validar backend
            const backendTempDir = path_1.default.join(__dirname, `../../temp/validate_backend_${Date.now()}`);
            const backendZipExtracted = new adm_zip_1.default(backendZip);
            backendZipExtracted.extractAllTo(backendTempDir, true);
            const validator = new CodeValidator_1.CodeValidator();
            const backendValidation = await validator.validateSpringBoot(backendTempDir);
            await fs_extra_1.default.remove(backendTempDir); // Limpiar
            if (!backendValidation.success) {
                console.error('⚠️  Backend tiene advertencias de compilación:');
                backendValidation.errors.forEach(err => console.error(`   - ${err.file}: ${err.message}`));
                console.log('📦 Se continuará con la generación. El ZIP incluirá el código con advertencias.');
                // NO retornar error, solo continuar
            }
            else {
                console.log(`✅ Backend validado (${backendValidation.correctionAttempts} intentos)`);
            }
            // Validar frontend (Flutter analyze)
            const frontendTempDir = path_1.default.join(__dirname, `../../temp/validate_frontend_${Date.now()}`);
            const frontendZipExtracted = new adm_zip_1.default(frontendZip);
            frontendZipExtracted.extractAllTo(frontendTempDir, true);
            const frontendValidation = await validator.validateFlutter(frontendTempDir);
            await fs_extra_1.default.remove(frontendTempDir); // Limpiar
            if (!frontendValidation.success) {
                console.error('⚠️  Frontend tiene advertencias:');
                frontendValidation.errors.forEach(err => console.error(`   - ${err.file}: ${err.message}`));
                console.log('📦 Se continuará con la generación. El ZIP incluirá el código con advertencias.');
                // NO retornar error, solo continuar
            }
            else {
                console.log(`✅ Frontend validado (${frontendValidation.correctionAttempts} intentos)`);
            }
        }
        else {
            console.log('⚠️  Validación omitida (skipValidation: true)');
        }
        // 4. Generar archivos Docker
        console.log('🐳 Paso 4/6: Generando archivos Docker...');
        const dockerFiles = generateDockerFiles(sanitizedProjectName, backendConfig.databaseType);
        // 5. Generar README.md
        console.log('📝 Paso 5/6: Generando README.md...');
        const readme = generateREADME(parsedDiagram, {
            ...config,
            ...backendConfig,
            projectName: sanitizedProjectName
        });
        // 5.5. Generar Postman Collection
        console.log('📮 Paso 5.5/6: Generando Postman Collection...');
        const postmanCollection = generatePostmanCollection(parsedDiagram, sanitizedProjectName, backendConfig);
        // 6. Empaquetar todo en un solo ZIP
        console.log('📦 Paso 6/6: Empaquetando proyecto completo...');
        const finalZip = await packageFullProject(backendZip, frontendZip, dockerFiles, readme, postmanCollection, sanitizedProjectName);
        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`✅ ===== PROYECTO COMPLETO GENERADO EN ${duration}s =====`);
        // Enviar ZIP al cliente
        const fileName = `${config?.projectName || 'MyApp'}_fullstack_${Date.now()}.zip`;
        res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);
        res.setHeader('Content-Type', 'application/zip');
        res.send(finalZip);
    }
    catch (error) {
        console.error('❌ Error generando proyecto completo:', error);
        res.status(500).json({
            error: 'Error al generar proyecto completo',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};
exports.generateFullProject = generateFullProject;
/**
 * Generar solo Flutter (basado en backend temporal)
 */
const generateFlutterOnly = async (req, res) => {
    console.log('🎨 Generando SOLO Flutter...');
    try {
        const { springBootZip, config } = req.body;
        if (!springBootZip) {
            return res.status(400).json({ error: 'Se requiere springBootZip (base64)' });
        }
        console.log('📦 Recibido backend ZIP en base64, tamaño:', springBootZip.length);
        // Convertir base64 a buffer
        const backendZipBuffer = Buffer.from(springBootZip, 'base64');
        console.log('📦 Buffer creado, tamaño:', backendZipBuffer.length, 'bytes');
        // Generar Flutter usando el backend
        console.log('🎨 Llamando expertFlutterGenerator...');
        const flutterZipBuffer = await expertFlutterGenerator_1.expertFlutterGenerator.process({
            springBootZip: backendZipBuffer,
            config: {
                projectName: config.projectName || 'my_app',
                appName: config.appName || 'Mi App',
                packageName: config.packageName || 'com.example.app',
                includeAuth: config.includeAuth ?? false,
            }
        });
        console.log('✅ Flutter generado, tamaño:', flutterZipBuffer.length, 'bytes');
        // Enviar solo el Flutter
        res.setHeader('Content-Disposition', `attachment; filename="${config.projectName || 'flutter_app'}.zip"`);
        res.setHeader('Content-Type', 'application/zip');
        res.send(flutterZipBuffer);
    }
    catch (error) {
        console.error('❌ Error generando Flutter:', error);
        res.status(500).json({
            error: 'Error al generar Flutter',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};
exports.generateFlutterOnly = generateFlutterOnly;
/**
 * Genera archivo Postman Collection con todos los endpoints
 */
function generatePostmanCollection(diagram, projectName, config) {
    const collection = {
        info: {
            name: `${projectName} API`,
            description: `Colección de endpoints generados automáticamente para ${projectName}`,
            schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
        },
        variable: [
            {
                key: "baseUrl",
                value: "http://localhost:8080",
                type: "string"
            },
            {
                key: "authToken",
                value: "",
                type: "string"
            }
        ],
        item: []
    };
    // Generar endpoints para cada clase
    for (const cls of diagram.classes) {
        const entityName = cls.name.toLowerCase();
        const entityPlural = `${entityName}s`;
        const folderItems = [
            // GET ALL
            {
                name: `Get All ${cls.name}s`,
                request: {
                    method: "GET",
                    header: [],
                    url: {
                        raw: "{{baseUrl}}/api/" + entityPlural,
                        host: ["{{baseUrl}}"],
                        path: ["api", entityPlural]
                    },
                    description: `Obtiene la lista completa de ${cls.name}s`
                },
                response: []
            },
            // GET BY ID
            {
                name: `Get ${cls.name} by ID`,
                request: {
                    method: "GET",
                    header: [],
                    url: {
                        raw: "{{baseUrl}}/api/" + entityPlural + "/1",
                        host: ["{{baseUrl}}"],
                        path: ["api", entityPlural, "1"]
                    },
                    description: `Obtiene un ${cls.name} específico por ID`
                },
                response: []
            },
            // CREATE
            {
                name: `Create ${cls.name}`,
                request: {
                    method: "POST",
                    header: [
                        {
                            key: "Content-Type",
                            value: "application/json"
                        }
                    ],
                    body: {
                        mode: "raw",
                        raw: JSON.stringify(generateSampleBody(cls), null, 2)
                    },
                    url: {
                        raw: "{{baseUrl}}/api/" + entityPlural,
                        host: ["{{baseUrl}}"],
                        path: ["api", entityPlural]
                    },
                    description: `Crea un nuevo ${cls.name}`
                },
                response: []
            },
            // UPDATE
            {
                name: `Update ${cls.name}`,
                request: {
                    method: "PUT",
                    header: [
                        {
                            key: "Content-Type",
                            value: "application/json"
                        }
                    ],
                    body: {
                        mode: "raw",
                        raw: JSON.stringify(generateSampleBody(cls, true), null, 2)
                    },
                    url: {
                        raw: "{{baseUrl}}/api/" + entityPlural + "/1",
                        host: ["{{baseUrl}}"],
                        path: ["api", entityPlural, "1"]
                    },
                    description: `Actualiza un ${cls.name} existente`
                },
                response: []
            },
            // DELETE
            {
                name: `Delete ${cls.name}`,
                request: {
                    method: "DELETE",
                    header: [],
                    url: {
                        raw: "{{baseUrl}}/api/" + entityPlural + "/1",
                        host: ["{{baseUrl}}"],
                        path: ["api", entityPlural, "1"]
                    },
                    description: `Elimina un ${cls.name} por ID`
                },
                response: []
            }
        ];
        // Si incluye seguridad, agregar endpoints de autenticación
        if (config.includeSecurity && cls.name.toLowerCase() === 'user') {
            folderItems.unshift({
                name: "Login",
                request: {
                    method: "POST",
                    header: [
                        {
                            key: "Content-Type",
                            value: "application/json"
                        }
                    ],
                    body: {
                        mode: "raw",
                        raw: JSON.stringify({
                            username: "admin",
                            password: "admin123"
                        }, null, 2)
                    },
                    url: {
                        raw: "{{baseUrl}}/api/auth/login",
                        host: ["{{baseUrl}}"],
                        path: ["api", "auth", "login"]
                    },
                    description: "Autenticación de usuario"
                },
                response: []
            }, {
                name: "Register",
                request: {
                    method: "POST",
                    header: [
                        {
                            key: "Content-Type",
                            value: "application/json"
                        }
                    ],
                    body: {
                        mode: "raw",
                        raw: JSON.stringify(generateSampleBody(cls), null, 2)
                    },
                    url: {
                        raw: "{{baseUrl}}/api/auth/register",
                        host: ["{{baseUrl}}"],
                        path: ["api", "auth", "register"]
                    },
                    description: "Registro de nuevo usuario"
                },
                response: []
            });
        }
        collection.item.push({
            name: cls.name,
            item: folderItems
        });
    }
    // Agregar carpeta de Health Check
    collection.item.push({
        name: "Health & Monitoring",
        item: [
            {
                name: "Health Check",
                request: {
                    method: "GET",
                    header: [],
                    url: {
                        raw: "{{baseUrl}}/actuator/health",
                        host: ["{{baseUrl}}"],
                        path: ["actuator", "health"]
                    },
                    description: "Verifica el estado del servicio"
                },
                response: []
            },
            {
                name: "API Info",
                request: {
                    method: "GET",
                    header: [],
                    url: {
                        raw: "{{baseUrl}}/actuator/info",
                        host: ["{{baseUrl}}"],
                        path: ["actuator", "info"]
                    },
                    description: "Información del API"
                },
                response: []
            }
        ]
    });
    // Si tiene Swagger habilitado
    if (config.includeSwagger) {
        collection.item.push({
            name: "Documentation",
            item: [
                {
                    name: "Swagger UI",
                    request: {
                        method: "GET",
                        header: [],
                        url: {
                            raw: "{{baseUrl}}/swagger-ui.html",
                            host: ["{{baseUrl}}"],
                            path: ["swagger-ui.html"]
                        },
                        description: "Documentación Swagger UI"
                    },
                    response: []
                },
                {
                    name: "OpenAPI JSON",
                    request: {
                        method: "GET",
                        header: [],
                        url: {
                            raw: "{{baseUrl}}/v3/api-docs",
                            host: ["{{baseUrl}}"],
                            path: ["v3", "api-docs"]
                        },
                        description: "Especificación OpenAPI en JSON"
                    },
                    response: []
                }
            ]
        });
    }
    return JSON.stringify(collection, null, 2);
}
/**
 * Genera un cuerpo de ejemplo para un request basado en los atributos de la clase
 */
function generateSampleBody(cls, includeId = false) {
    const body = {};
    for (const attr of cls.attributes) {
        if (attr.name.toLowerCase() === 'id' && !includeId) {
            continue; // Saltar ID en creación
        }
        // Generar valor de ejemplo según el tipo
        const attrType = attr.type.toLowerCase();
        if (attrType.includes('string')) {
            if (attr.name.toLowerCase().includes('email')) {
                body[attr.name] = 'ejemplo@email.com';
            }
            else if (attr.name.toLowerCase().includes('password') || attr.name.toLowerCase().includes('contraseña')) {
                body[attr.name] = 'password123';
            }
            else if (attr.name.toLowerCase().includes('phone') || attr.name.toLowerCase().includes('telefono')) {
                body[attr.name] = '+591 12345678';
            }
            else {
                body[attr.name] = `Ejemplo ${attr.name}`;
            }
        }
        else if (attrType.includes('int') || attrType.includes('long')) {
            if (attr.name.toLowerCase() === 'id') {
                body[attr.name] = 1;
            }
            else {
                body[attr.name] = 100;
            }
        }
        else if (attrType.includes('double') || attrType.includes('float') || attrType.includes('decimal')) {
            body[attr.name] = 99.99;
        }
        else if (attrType.includes('bool')) {
            body[attr.name] = true;
        }
        else if (attrType.includes('date') || attrType.includes('time')) {
            body[attr.name] = new Date().toISOString();
        }
        else {
            body[attr.name] = `Valor de ejemplo`;
        }
    }
    return body;
}
/**
 * Genera archivos Docker y docker-compose.yml CON POSTGRESQL
 */
function generateDockerFiles(projectName, databaseType = 'postgresql') {
    const backendDockerfile = `# Dockerfile para Backend Spring Boot
FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /app
COPY backend/pom.xml .
COPY backend/src ./src
RUN mvn clean package -DskipTests

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]`;
    const frontendDockerfile = `# Dockerfile para Frontend Flutter Web
FROM ghcr.io/cirruslabs/flutter:stable AS build
WORKDIR /app
COPY frontend/pubspec.* ./
RUN flutter pub get
COPY frontend/ .
RUN flutter build web --release

FROM nginx:alpine
COPY --from=build /app/build/web /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`;
    // Docker Compose con PostgreSQL
    const dockerCompose = `version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: ${projectName.toLowerCase()}_postgres
    environment:
      POSTGRES_DB: ${projectName.toLowerCase()}
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: admin123
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    networks:
      - app-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U admin"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    container_name: ${projectName.toLowerCase()}_backend
    ports:
      - "8080:8080"
    environment:
      - SPRING_PROFILES_ACTIVE=prod
      - SPRING_DATASOURCE_URL=jdbc:postgresql://postgres:5432/${projectName.toLowerCase()}
      - SPRING_DATASOURCE_USERNAME=admin
      - SPRING_DATASOURCE_PASSWORD=admin123
      - SPRING_JPA_HIBERNATE_DDL_AUTO=update
    networks:
      - app-network
    depends_on:
      postgres:
        condition: service_healthy
    restart: unless-stopped

  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    container_name: ${projectName.toLowerCase()}_frontend
    ports:
      - "80:80"
    environment:
      - API_URL=http://backend:8080
    depends_on:
      - backend
    networks:
      - app-network
    restart: unless-stopped

volumes:
  postgres_data:
    driver: local

networks:
  app-network:
    driver: bridge`;
    return {
        'Dockerfile.backend': backendDockerfile,
        'Dockerfile.frontend': frontendDockerfile,
        'docker-compose.yml': dockerCompose
    };
}
/**
 * Genera README.md completo con instrucciones
 */
function generateREADME(diagram, config) {
    const projectName = config?.projectName || 'MyApp';
    const hasAuth = config?.includeSecurity || false;
    return `# ${projectName} - Proyecto Full Stack

Proyecto generado automáticamente con **Backend Spring Boot** y **Frontend Flutter**.

## 📋 Contenido del Proyecto

\`\`\`
${projectName}/
├── backend/                 # Backend Spring Boot
│   ├── src/
│   │   ├── main/java/      # Código fuente
│   │   └── test/java/      # Tests
│   ├── pom.xml             # Dependencias Maven
│   ├── mvnw                # Maven Wrapper (Linux/Mac)
│   ├── mvnw.cmd            # Maven Wrapper (Windows)
│   └── .mvn/               # Maven Wrapper config
├── frontend/               # Frontend Flutter
│   ├── lib/
│   │   ├── models/         # Modelos Dart
│   │   ├── services/       # Servicios API
│   │   ├── screens/        # Pantallas
│   │   └── main.dart       # Punto de entrada
│   ├── android/            # Configuración Android
│   ├── pubspec.yaml        # Dependencias Flutter
│   └── README.md           # Documentación del frontend
├── docker-compose.yml      # Docker Compose con PostgreSQL
├── Dockerfile.backend      # Dockerfile del backend
├── Dockerfile.frontend     # Dockerfile del frontend
├── postman_collection.json # 📮 Colección de Postman
├── START.sh                # Script de inicio (Linux/Mac)
├── START.bat               # Script de inicio (Windows)
└── README.md               # Este archivo
\`\`\`

## 🏗️ Arquitectura

### Backend (Spring Boot)
- **Framework**: Spring Boot 3.x
- **Base de Datos**: ${config?.databaseType || 'PostgreSQL'}
- **Entidades**: ${diagram.classes?.length || 0} entidades JPA
- **API REST**: Endpoints CRUD completos
- **Documentación**: Swagger UI (${config?.includeSwagger ? 'Habilitado' : 'Disponible'})
${hasAuth ? '- **Seguridad**: Spring Security con JWT' : ''}

### Frontend (Flutter)
- **Framework**: Flutter 3.x
- **Comunicación**: HTTP client integrado
- **Pantallas**: CRUD completas para cada entidad
- **Navegación**: Rutas nombradas

### Base de Datos
- **Motor**: PostgreSQL 15
- **Usuario**: admin
- **Password**: admin123
- **Puerto**: 5432
- **Nombre DB**: ${projectName.toLowerCase()}

## 🚀 Inicio Rápido

### Opción 1: Con Docker (Recomendado) 🐳

Esta opción levanta **automáticamente** PostgreSQL + Backend + Frontend:

\`\`\`bash
# 1. Levantar todos los servicios
docker-compose up --build

# 2. Esperar a que todos los servicios estén listos (2-3 minutos)

# 3. Acceder a:
# - Backend API: http://localhost:8080
# - Frontend Web: http://localhost
# - PostgreSQL: localhost:5432
# - Swagger UI: http://localhost:8080/swagger-ui.html
\`\`\`

Para detener:
\`\`\`bash
docker-compose down
\`\`\`

Para detener y eliminar datos:
\`\`\`bash
docker-compose down -v
\`\`\`

---

### Opción 2: Manual (Desarrollo)

#### 1. Iniciar PostgreSQL

\`\`\`bash
# Con Docker (recomendado):
docker-compose up postgres

# O instalar PostgreSQL localmente y crear la base de datos:
createdb ${projectName.toLowerCase()}
\`\`\`

#### 2. Backend

\`\`\`bash
cd backend

# Dar permisos a Maven Wrapper (Linux/Mac)
chmod +x mvnw

# Compilar y ejecutar
./mvnw spring-boot:run

# En Windows:
mvnw.cmd spring-boot:run

# Swagger UI: http://localhost:8080/swagger-ui.html
# API Docs: http://localhost:8080/v3/api-docs
\`\`\`

#### 3. Frontend

\`\`\`bash
cd frontend

# Instalar dependencias
flutter pub get

# Ejecutar en web
flutter run -d chrome

# O ejecutar en dispositivo móvil
flutter run
\`\`\`

---

### Opción 3: Scripts de Inicio Automático

#### Linux/Mac:
\`\`\`bash
chmod +x START.sh
./START.sh
\`\`\`

#### Windows:
\`\`\`bash
START.bat
\`\`\`

## 📮 Probar API con Postman

El proyecto incluye una colección de Postman lista para usar:

\`\`\`bash
# 1. Importar en Postman
# - Abrir Postman
# - Click en "Import"
# - Seleccionar el archivo: postman_collection.json

# 2. Configurar variables (opcional)
# - baseUrl: http://localhost:8080 (ya configurado)
# - authToken: (se llenará automáticamente al hacer login)

# 3. Probar endpoints
# - Carpeta por cada entidad
# - GET, POST, PUT, DELETE para cada una
# - Ejemplos de body incluidos
\`\`\`

La colección incluye:
- ✅ Todos los endpoints CRUD
- ✅ Ejemplos de request body
- ✅ Health checks
- ✅ Documentación Swagger
${hasAuth ? '- ✅ Endpoints de autenticación (Login/Register)' : ''}

## 📡 Endpoints API

El backend expone los siguientes endpoints:

${diagram.classes?.map((cls) => {
        const entityName = cls.name.toLowerCase();
        return `
### ${cls.name}
- \`GET /api/${entityName}s\` - Listar todos
- \`GET /api/${entityName}s/{id}\` - Obtener por ID
- \`POST /api/${entityName}s\` - Crear nuevo
- \`PUT /api/${entityName}s/{id}\` - Actualizar
- \`DELETE /api/${entityName}s/{id}\` - Eliminar
`;
    }).join('') || ''}

### Monitoreo y Salud
- \`GET /actuator/health\` - Estado del servicio
- \`GET /actuator/info\` - Información del API
${config?.includeSwagger ? `
### Documentación
- \`GET /swagger-ui.html\` - Swagger UI interactivo
- \`GET /v3/api-docs\` - OpenAPI Specification JSON
` : ''}

## 🧪 Testing

### Backend
\`\`\`bash
cd backend
mvn test
\`\`\`

### Frontend
\`\`\`bash
cd frontend
flutter test
\`\`\`

## 📦 Despliegue en Producción

### Backend (Jar standalone)
\`\`\`bash
cd backend
mvn clean package
java -jar target/*.jar
\`\`\`

### Frontend (Web)
\`\`\`bash
cd frontend
flutter build web
# Los archivos están en build/web/
\`\`\`

### Frontend (APK Android)
\`\`\`bash
cd frontend
flutter build apk --release
# El APK está en build/app/outputs/flutter-apk/
\`\`\`

## 🔧 Configuración

### Backend (application.properties)
\`\`\`properties
server.port=8080
spring.datasource.url=jdbc:h2:mem:testdb
spring.jpa.hibernate.ddl-auto=update
\`\`\`

### Frontend (lib/config/app_config.dart)
\`\`\`dart
static const String baseUrl = 'http://localhost:8080';
\`\`\`

## 📄 Licencia

Proyecto generado automáticamente. Libre para uso y modificación.

## 💡 Notas

- El backend usa H2 en memoria por defecto. Cambia a PostgreSQL/MySQL en producción.
- El frontend está configurado para conectarse a localhost:8080. Actualiza la URL en producción.
${hasAuth ? '- Las credenciales por defecto están en el código. ¡CÁMBIALAS antes de desplegar!' : ''}

## 🆘 Soporte

Para problemas o consultas, revisa:
1. Los logs del backend: \`backend/logs/\`
2. La consola de Flutter
3. Los tests unitarios

---

**Generado automáticamente el ${new Date().toLocaleString()}**
`;
}
/**
 * Empaqueta backend, frontend, docker files, README y Postman en un solo ZIP
 */
async function packageFullProject(backendZip, frontendZip, dockerFiles, readme, postmanCollection, projectName) {
    return new Promise((resolve, reject) => {
        const archive = (0, archiver_1.default)('zip', { zlib: { level: 9 } });
        const buffers = [];
        archive.on('data', (buffer) => buffers.push(buffer));
        archive.on('end', () => resolve(Buffer.concat(buffers)));
        archive.on('error', (err) => reject(err));
        // Extraer backend y frontend de sus ZIPs
        const backendZipExtracted = new adm_zip_1.default(backendZip);
        const frontendZipExtracted = new adm_zip_1.default(frontendZip);
        // Añadir backend
        backendZipExtracted.getEntries().forEach(entry => {
            if (!entry.isDirectory) {
                archive.append(entry.getData(), { name: `backend/${entry.entryName}` });
            }
        });
        // Añadir frontend
        frontendZipExtracted.getEntries().forEach(entry => {
            if (!entry.isDirectory) {
                archive.append(entry.getData(), { name: `frontend/${entry.entryName}` });
            }
        });
        // Añadir Docker files
        for (const [fileName, content] of Object.entries(dockerFiles)) {
            archive.append(content, { name: fileName });
        }
        // Añadir README
        archive.append(readme, { name: 'README.md' });
        // Añadir Postman Collection
        archive.append(postmanCollection, { name: 'postman_collection.json' });
        // Añadir script de inicio mejorado
        const startScript = `#!/bin/bash
echo "🚀 Iniciando ${projectName}..."
echo ""
echo "Opción 1: Docker (Recomendado)"
echo "  docker-compose up --build"
echo ""
echo "Opción 2: Manual"
echo "  Terminal 1: cd backend && chmod +x mvnw && ./mvnw spring-boot:run"
echo "  Terminal 2: cd frontend && flutter pub get && flutter run -d chrome"
echo ""
echo "📮 Postman Collection disponible en: postman_collection.json"
echo "   Impórtala en Postman para probar los endpoints"
echo ""
read -p "Presiona Enter para continuar..."
`;
        archive.append(startScript, { name: 'START.sh', mode: 0o755 });
        // Añadir script para Windows
        const startScriptWin = `@echo off
echo 🚀 Iniciando ${projectName}...
echo.
echo Opción 1: Docker (Recomendado)
echo   docker-compose up --build
echo.
echo Opción 2: Manual
echo   Terminal 1: cd backend ^&^& mvnw.cmd spring-boot:run
echo   Terminal 2: cd frontend ^&^& flutter pub get ^&^& flutter run -d chrome
echo.
echo 📮 Postman Collection disponible en: postman_collection.json
echo    Impórtala en Postman para probar los endpoints
echo.
pause
`;
        archive.append(startScriptWin, { name: 'START.bat' });
        archive.finalize();
    });
}
