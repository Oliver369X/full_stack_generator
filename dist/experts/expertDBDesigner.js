"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expertDBDesigner = void 0;
const expertBase_1 = require("./expertBase");
const generative_ai_1 = require("@google/generative-ai");
// Funciones auxiliares
function quickDBAnalysis(diagram) {
    const suggestions = [];
    const issues = [];
    const strengths = [];
    // Verificar campos de auditoría
    for (const cls of diagram.classes) {
        const hasCreatedAt = cls.attributes.some(a => a.name === 'createdAt');
        const hasUpdatedAt = cls.attributes.some(a => a.name === 'updatedAt');
        if (!hasCreatedAt || !hasUpdatedAt) {
            suggestions.push({
                type: 'audit',
                severity: 'warning',
                title: `Agregar campos de auditoría a ${cls.name}`,
                description: 'Campos createdAt y updatedAt son buenas prácticas',
                affectedClasses: [cls.name],
                autoFixable: true,
                fix: {
                    action: 'add_attributes',
                    details: {
                        classId: cls.id,
                        attributes: [
                            { name: 'createdAt', type: 'LocalDateTime', visibility: 'private' },
                            { name: 'updatedAt', type: 'LocalDateTime', visibility: 'private' }
                        ]
                    }
                }
            });
            issues.push(`${cls.name} sin auditoría`);
        }
        else {
            strengths.push(`${cls.name} tiene auditoría`);
        }
    }
    // Verificar normalización básica
    for (const cls of diagram.classes) {
        if (cls.attributes.length > 15) {
            suggestions.push({
                type: 'normalization',
                severity: 'warning',
                title: `${cls.name} podría necesitar normalización`,
                description: 'Muchos atributos podrían indicar falta de normalización',
                affectedClasses: [cls.name],
                autoFixable: false
            });
            issues.push(`${cls.name} tiene ${cls.attributes.length} atributos`);
        }
    }
    // Verificar claves primarias
    for (const cls of diagram.classes) {
        const hasId = cls.attributes.some(a => a.name === 'id' || a.name.endsWith('Id'));
        if (!hasId) {
            suggestions.push({
                type: 'constraint',
                severity: 'critical',
                title: `${cls.name} necesita clave primaria`,
                description: 'Toda entidad debe tener una clave primaria',
                affectedClasses: [cls.name],
                autoFixable: true,
                fix: {
                    action: 'add_attributes',
                    details: {
                        classId: cls.id,
                        attributes: [{ name: 'id', type: 'Long', visibility: 'private' }]
                    }
                }
            });
            issues.push(`${cls.name} sin PK`);
        }
        else {
            strengths.push(`${cls.name} tiene PK`);
        }
    }
    return {
        suggestions,
        analysis: {
            normalizationLevel: suggestions.some(s => s.severity === 'critical') ? '1NF' : '2NF',
            issues,
            strengths
        }
    };
}
function applyAutoFixes(diagram, suggestions) {
    const modifiedDiagram = JSON.parse(JSON.stringify(diagram));
    for (const suggestion of suggestions) {
        if (suggestion.autoFixable && suggestion.fix) {
            const { action, details } = suggestion.fix;
            if (action === 'add_attributes' && details.attributes) {
                const cls = modifiedDiagram.classes.find((c) => c.id === details.classId);
                if (cls) {
                    cls.attributes.push(...details.attributes);
                }
            }
        }
    }
    return modifiedDiagram;
}
exports.expertDBDesigner = (0, expertBase_1.createExpert)({
    name: 'Database Designer & Optimizer',
    systemPrompt: `Eres un experto en diseño de bases de datos relacionales, normalización y optimización. Tu tarea es analizar diagramas UML de clases y sugerir mejoras para crear una base de datos robusta, escalable y bien diseñada.

**ÁREAS DE ANÁLISIS:**

1. **NORMALIZACIÓN (1FN, 2FN, 3FN, BCNF)**
   - Detectar dependencias funcionales
   - Identificar redundancia de datos
   - Sugerir división de tablas cuando sea necesario
   - Verificar que cada tabla tenga clave primaria
   - Detectar atributos multivaluados

2. **ÍNDICES Y PERFORMANCE**
   - Campos que deberían tener índices (búsquedas frecuentes)
   - Claves foráneas sin índices
   - Campos únicos (email, username, código, etc.)
   - Índices compuestos sugeridos

3. **CONSTRAINTS Y VALIDACIONES**
   - NOT NULL apropiados
   - UNIQUE constraints
   - CHECK constraints (rangos, valores válidos)
   - DEFAULT values recomendados

4. **AUDITORÍA Y TRACKING**
   - Campos de auditoría: createdAt, updatedAt, deletedAt
   - createdBy, updatedBy (si hay usuarios)
   - version (para optimistic locking)
   - Soft deletes vs hard deletes

5. **RELACIONES**
   - Verificar cardinalidades correctas
   - Detectar relaciones faltantes
   - Tablas de join para many-to-many
   - Cascade behaviors apropiados

6. **NOMENCLATURA Y CONVENCIONES**
   - Nombres de tablas consistentes (snake_case, plural)
   - Nombres de columnas claros
   - Prefijos/sufijos estándar

**FORMATO DE RESPUESTA (JSON):**
\`\`\`json
{
  "suggestions": [
    {
      "type": "normalization",
      "severity": "critical",
      "title": "Violación de 3FN en clase User",
      "description": "El campo 'cityName' depende de 'cityId', no de la clave primaria",
      "affectedClasses": ["User"],
      "autoFixable": true,
      "fix": {
        "action": "split_table",
        "details": {
          "newTable": "City",
          "attributes": ["id", "name"],
          "relationship": "ManyToOne"
        }
      }
    }
  ],
  "analysis": {
    "normalizationLevel": "2FN (Parcial)",
    "issues": ["3 tablas violan 3FN", "5 campos sin índice necesario"],
    "strengths": ["Todas las tablas tienen PK", "Relaciones bien definidas"]
  }
}
\`\`\`

**REGLAS:**
- Prioriza CRÍTICO para problemas que causan anomalías de datos
- WARNING para problemas de performance
- SUGGESTION para mejoras opcionales
- Solo marca autoFixable=true si puedes describir el fix exacto
- Sé específico: menciona nombres de clases y atributos`,
    async process(input) {
        console.log('🗄️  Analizando diseño de base de datos...');
        try {
            // 1. Análisis rápido sin IA (reglas básicas)
            const analysis = quickDBAnalysis(input.umlDiagram);
            console.log(`✅ Análisis rápido: ${analysis.suggestions.length} sugerencias`);
            // 2. Si mode === 'auto', aplicar correcciones automáticas
            if (input.mode === 'auto') {
                const improvedDiagram = applyAutoFixes(input.umlDiagram, analysis.suggestions);
                return {
                    ...analysis,
                    improvedDiagram
                };
            }
            return analysis;
        }
        catch (error) {
            console.error('❌ Error en expertDBDesigner:', error);
            throw new Error(`Error al analizar diseño de BD: ${error.message}`);
        }
    }
});
/**
 * Análisis rápido basado en reglas (sin IA)
 */
exports.expertDBDesigner.quickDBAnalysis = function (diagram) {
    const suggestions = [];
    for (const cls of diagram.classes) {
        // 1. Verificar clave primaria
        const hasId = cls.attributes.some(attr => attr.name.toLowerCase() === 'id' || attr.name.toLowerCase().endsWith('id'));
        if (!hasId) {
            suggestions.push({
                type: 'constraint',
                severity: 'critical',
                title: `Clase ${cls.name} sin clave primaria`,
                description: 'Toda tabla debe tener una clave primaria única para identificar registros',
                affectedClasses: [cls.name],
                autoFixable: true,
                fix: {
                    action: 'add_attribute',
                    details: {
                        name: 'id',
                        type: 'Long',
                        visibility: 'private'
                    }
                }
            });
        }
        // 2. Verificar campos de auditoría
        const hasCreatedAt = cls.attributes.some(attr => attr.name.toLowerCase().includes('created'));
        const hasUpdatedAt = cls.attributes.some(attr => attr.name.toLowerCase().includes('updated'));
        if (!hasCreatedAt || !hasUpdatedAt) {
            suggestions.push({
                type: 'audit',
                severity: 'warning',
                title: `${cls.name} sin campos de auditoría`,
                description: 'Se recomienda agregar createdAt y updatedAt para tracking de cambios',
                affectedClasses: [cls.name],
                autoFixable: true,
                fix: {
                    action: 'add_audit_fields',
                    details: {
                        fields: [
                            { name: 'createdAt', type: 'LocalDateTime' },
                            { name: 'updatedAt', type: 'LocalDateTime' }
                        ]
                    }
                }
            });
        }
        // 3. Verificar campos únicos
        for (const attr of cls.attributes) {
            const fieldName = attr.name.toLowerCase();
            const shouldBeUnique = ['email', 'username', 'code', 'slug', 'dni', 'ruc'].some(keyword => fieldName.includes(keyword));
            if (shouldBeUnique && !suggestions.some(s => s.title.includes(`${attr.name} único`))) {
                suggestions.push({
                    type: 'constraint',
                    severity: 'warning',
                    title: `Campo ${attr.name} debería ser único`,
                    description: `El campo ${attr.name} probablemente debe tener constraint UNIQUE`,
                    affectedClasses: [cls.name],
                    autoFixable: true,
                    fix: {
                        action: 'add_unique_constraint',
                        details: {
                            field: attr.name
                        }
                    }
                });
            }
        }
        // 4. Verificar índices en claves foráneas
        const foreignKeys = cls.attributes.filter(attr => attr.name.toLowerCase().endsWith('id') && attr.name.toLowerCase() !== 'id');
        for (const fk of foreignKeys) {
            suggestions.push({
                type: 'index',
                severity: 'suggestion',
                title: `Agregar índice en ${cls.name}.${fk.name}`,
                description: 'Las claves foráneas deben tener índices para mejorar performance en JOINs',
                affectedClasses: [cls.name],
                autoFixable: true,
                fix: {
                    action: 'add_index',
                    details: {
                        field: fk.name
                    }
                }
            });
        }
    }
    // 5. Verificar relaciones many-to-many sin tabla intermedia
    const manyToManyRels = diagram.relationships.filter(rel => rel.type === 'many-to-many');
    for (const rel of manyToManyRels) {
        const sourceClass = diagram.classes.find(c => c.id === rel.sourceClassId);
        const targetClass = diagram.classes.find(c => c.id === rel.targetClassId);
        if (sourceClass && targetClass) {
            const joinTableName = `${sourceClass.name}${targetClass.name}`;
            const joinTableExists = diagram.classes.some(c => c.name === joinTableName);
            if (!joinTableExists) {
                suggestions.push({
                    type: 'relationship',
                    severity: 'warning',
                    title: `Falta tabla intermedia para ${sourceClass.name} ↔ ${targetClass.name}`,
                    description: 'Las relaciones many-to-many necesitan una tabla de join',
                    affectedClasses: [sourceClass.name, targetClass.name],
                    autoFixable: true,
                    fix: {
                        action: 'create_join_table',
                        details: {
                            name: joinTableName,
                            attributes: [
                                { name: 'id', type: 'Long' },
                                { name: `${sourceClass.name.toLowerCase()}Id`, type: 'Long' },
                                { name: `${targetClass.name.toLowerCase()}Id`, type: 'Long' }
                            ]
                        }
                    }
                });
            }
        }
    }
    // Análisis general
    const criticalCount = suggestions.filter(s => s.severity === 'critical').length;
    const warningCount = suggestions.filter(s => s.severity === 'warning').length;
    let normalizationLevel = '3FN';
    if (criticalCount > 0)
        normalizationLevel = '1FN (Problemas críticos)';
    else if (warningCount > 3)
        normalizationLevel = '2FN (Mejoras necesarias)';
    return {
        suggestions,
        analysis: {
            normalizationLevel,
            issues: [
                criticalCount > 0 ? `${criticalCount} problemas críticos` : '',
                warningCount > 0 ? `${warningCount} advertencias` : ''
            ].filter(Boolean),
            strengths: [
                diagram.classes.length > 0 ? 'Estructura de clases definida' : '',
                diagram.relationships.length > 0 ? 'Relaciones establecidas' : ''
            ].filter(Boolean)
        }
    };
};
/**
 * Análisis profundo con IA
 */
exports.expertDBDesigner.deepAnalysisWithAI = async function (diagram, quickAnalysis) {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const genAI = new generative_ai_1.GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash-latest',
        generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 8192,
        },
        safetySettings: [
            { category: generative_ai_1.HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE },
            { category: generative_ai_1.HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE },
            { category: generative_ai_1.HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE },
            { category: generative_ai_1.HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: generative_ai_1.HarmBlockThreshold.BLOCK_NONE },
        ]
    });
    const prompt = `${exports.expertDBDesigner.systemPrompt}

**DIAGRAMA UML A ANALIZAR:**
${JSON.stringify(diagram, null, 2)}

**ANÁLISIS RÁPIDO (Base):**
${JSON.stringify(quickAnalysis, null, 2)}

Refina y completa el análisis. Responde SOLO con JSON:`;
    const result = await model.generateContent(prompt);
    const response = result.response;
    let text = response.text();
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
/**
 * Aplica correcciones automáticas al diagrama
 */
exports.expertDBDesigner.applyAutoFixes = function (diagram, suggestions) {
    const improved = JSON.parse(JSON.stringify(diagram)); // Deep clone
    for (const suggestion of suggestions) {
        if (!suggestion.autoFixable || !suggestion.fix)
            continue;
        switch (suggestion.fix.action) {
            case 'add_attribute':
                // Agregar atributo a clase
                for (const className of suggestion.affectedClasses) {
                    const cls = improved.classes.find((c) => c.name === className);
                    if (cls) {
                        cls.attributes.push({
                            name: suggestion.fix.details.name,
                            type: suggestion.fix.details.type,
                            visibility: suggestion.fix.details.visibility || 'private',
                            isRequired: true
                        });
                        console.log(`   ✓ Agregado ${suggestion.fix.details.name} a ${className}`);
                    }
                }
                break;
            case 'add_audit_fields':
                // Agregar campos de auditoría
                for (const className of suggestion.affectedClasses) {
                    const cls = improved.classes.find((c) => c.name === className);
                    if (cls) {
                        for (const field of suggestion.fix.details.fields) {
                            if (!cls.attributes.some((a) => a.name === field.name)) {
                                cls.attributes.push({
                                    name: field.name,
                                    type: field.type,
                                    visibility: 'private',
                                    isRequired: false
                                });
                            }
                        }
                        console.log(`   ✓ Agregados campos de auditoría a ${className}`);
                    }
                }
                break;
            case 'create_join_table':
                // Crear tabla intermedia
                const joinTable = {
                    id: `${suggestion.fix.details.name}_${Date.now()}`,
                    name: suggestion.fix.details.name,
                    attributes: suggestion.fix.details.attributes.map((attr) => ({
                        ...attr,
                        visibility: 'private',
                        isRequired: true
                    })),
                    methods: [],
                    position: { x: 0, y: 0 }
                };
                improved.classes.push(joinTable);
                console.log(`   ✓ Creada tabla intermedia ${suggestion.fix.details.name}`);
                break;
        }
    }
    return improved;
};
