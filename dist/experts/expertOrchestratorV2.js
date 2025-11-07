"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expertOrchestratorV2 = void 0;
const expertBase_1 = require("./expertBase");
const generative_ai_1 = require("@google/generative-ai");
const expertDiagramGenerator_1 = require("./expertDiagramGenerator");
const expertSpringBootTemplate_1 = require("./expertSpringBootTemplate");
const expertFlutterGenerator_1 = require("./expertFlutterGenerator");
const expertDBDesigner_1 = require("./expertDBDesigner");
const expertDiagramEditor_1 = require("./expertDiagramEditor");
const umlParser_1 = require("../utils/umlParser");
exports.expertOrchestratorV2 = (0, expertBase_1.createExpert)({
    name: 'AI Orchestrator V2 (Parallel Execution)',
    systemPrompt: `Eres un orquestador inteligente que coordina múltiples agentes de IA para completar tareas complejas de generación de software.

**AGENTES DISPONIBLES:**

1. **expertDiagramGenerator** - Genera diagramas UML desde texto
2. **expertDBDesigner** - Analiza y optimiza diseño de BD (normalización, índices)
3. **expertDiagramEditor** - Edita diagramas UML existentes
4. **expertSpringBootTemplate** - Genera backend Spring Boot
5. **expertFlutterGenerator** - Genera frontend Flutter
6. **expertBackendAnalyzer** - Analiza backend generado
7. **expertAuditor** - Audita calidad de código

**CAPACIDADES:**

- **Ejecución Paralela**: Cuando las tareas son independientes, ejecuta agentes en paralelo
- **Ejecución Secuencial**: Para tareas dependientes, ejecuta en orden
- **Detección Inteligente**: Analiza la query y determina el flujo óptimo
- **Manejo de Errores**: Si un agente falla, intenta recovery o continúa con otros

**FLUJOS COMUNES:**

1. Generar Proyecto Completo: Paralelo (expertDiagramGenerator + expertDBDesigner) → Secuencial (expertSpringBootTemplate → expertFlutterGenerator)

2. Optimizar Diagrama: Secuencial (expertDBDesigner → expertDiagramEditor)

3. Editar y Regenerar: Paralelo posible (expertSpringBootTemplate + Documentación + Tests)

**RESPUESTA (JSON):**
\`\`\`json
{
  "action": "generate_fullstack_parallel",
  "intent": "Generar proyecto completo optimizado",
  "steps": [
    {
      "step": 1,
      "agent": "expertDiagramGenerator",
      "status": "pending"
    },
    {
      "step": 2,
      "agent": "expertDBDesigner",
      "status": "pending"
    }
  ]
}
\`\`\`

Detecta el idioma del usuario y responde en el mismo idioma.`,
    async process(input) {
        console.log('🎯 Orquestador V2 iniciado...');
        console.log(`   Query: "${input.query}"`);
        console.log(`   Modo: ${input.mode || 'auto'}`);
        const startTime = Date.now();
        try {
            // 1. Analizar intent y determinar agentes necesarios
            const plan = await exports.expertOrchestratorV2.analyzePlanAndIntent(input);
            console.log(`📋 Plan de ejecución: ${plan.steps.length} pasos`);
            // 2. Ejecutar según modo
            const mode = input.mode || exports.expertOrchestratorV2.determineOptimalMode(plan);
            console.log(`⚙️  Modo de ejecución: ${mode}`);
            let results = {};
            if (mode === 'parallel') {
                results = await exports.expertOrchestratorV2.executeParallel(plan, input);
            }
            else {
                results = await exports.expertOrchestratorV2.executeSequential(plan, input);
            }
            const executionTime = Date.now() - startTime;
            console.log(`✅ Orquestación completada en ${(executionTime / 1000).toFixed(2)}s`);
            return {
                action: plan.action,
                intent: plan.intent,
                steps: plan.steps,
                results,
                executionTime,
                parallelExecutions: mode === 'parallel' ? plan.steps.length : 0
            };
        }
        catch (error) {
            console.error('❌ Error en orquestación:', error);
            return {
                action: 'error',
                intent: input.query,
                steps: [{
                        step: 1,
                        agent: 'orchestrator',
                        status: 'failed',
                        error: error.message
                    }],
                executionTime: Date.now() - startTime
            };
        }
    }
});
/**
 * Analiza la query y determina el plan de ejecución
 */
exports.expertOrchestratorV2.analyzePlanAndIntent = async function (input) {
    const query = input.query.toLowerCase();
    // Detectar acciones comunes
    if (query.includes('proyecto completo') || query.includes('fullstack') || query.includes('backend y frontend')) {
        return {
            action: 'generate_fullstack',
            intent: 'Generar proyecto full stack completo',
            steps: [
                { step: 1, agent: 'expertDiagramGenerator', status: 'pending' },
                { step: 2, agent: 'expertDBDesigner', status: 'pending' },
                { step: 3, agent: 'expertSpringBootTemplate', status: 'pending' },
                { step: 4, agent: 'expertFlutterGenerator', status: 'pending' }
            ]
        };
    }
    if (query.includes('optimiza') || query.includes('mejora') || query.includes('normaliza')) {
        return {
            action: 'optimize_diagram',
            intent: 'Optimizar diseño de base de datos',
            steps: [
                { step: 1, agent: 'expertDBDesigner', status: 'pending' }
            ]
        };
    }
    if (query.includes('genera diagrama') || query.includes('crear diagrama')) {
        return {
            action: 'generate_diagram',
            intent: 'Generar diagrama UML desde descripción',
            steps: [
                { step: 1, agent: 'expertDiagramGenerator', status: 'pending' }
            ]
        };
    }
    if (query.includes('backend') && !query.includes('frontend')) {
        return {
            action: 'generate_backend',
            intent: 'Generar solo backend Spring Boot',
            steps: [
                { step: 1, agent: 'expertSpringBootTemplate', status: 'pending' }
            ]
        };
    }
    // Fallback: análisis con IA
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    if (GEMINI_API_KEY) {
        try {
            const genAI = new generative_ai_1.GoogleGenerativeAI(GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-latest' });
            const prompt = `${exports.expertOrchestratorV2.systemPrompt}

Usuario: "${input.query}"
Contexto: ${JSON.stringify(input.context || {})}

Determina el plan de ejecución. Responde SOLO con JSON:`;
            const result = await model.generateContent(prompt);
            const text = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(text);
        }
        catch (error) {
            console.warn('⚠️  Análisis con IA falló, usando fallback');
        }
    }
    // Fallback genérico
    return {
        action: 'chat',
        intent: 'Respuesta conversacional',
        steps: [{ step: 1, agent: 'orchestrator', status: 'completed' }]
    };
};
/**
 * Determina el modo óptimo basado en el plan
 */
exports.expertOrchestratorV2.determineOptimalMode = function (plan) {
    // Si hay dependencias claras, usar secuencial
    const hasBackendAndFrontend = plan.steps.some(s => s.agent === 'expertSpringBootTemplate') &&
        plan.steps.some(s => s.agent === 'expertFlutterGenerator');
    if (hasBackendAndFrontend) {
        return 'sequential'; // Frontend necesita backend
    }
    // Si solo hay análisis/optimización, puede ser paralelo
    if (plan.steps.length > 1 && plan.steps.every(s => ['expertDBDesigner', 'expertAuditor', 'expertDiagramGenerator'].includes(s.agent))) {
        return 'parallel';
    }
    return 'sequential';
};
/**
 * Ejecuta pasos en paralelo
 */
exports.expertOrchestratorV2.executeParallel = async function (plan, input) {
    console.log('⚡ Ejecutando en modo PARALELO...');
    const promises = plan.steps.map(async (step) => {
        step.status = 'running';
        step.startTime = Date.now();
        try {
            const result = await exports.expertOrchestratorV2.executeAgent(step.agent, input);
            step.status = 'completed';
            step.result = result;
            step.endTime = Date.now();
            console.log(`   ✓ ${step.agent} completado en ${((step.endTime - step.startTime) / 1000).toFixed(2)}s`);
            return { agent: step.agent, result };
        }
        catch (error) {
            step.status = 'failed';
            step.error = error.message;
            step.endTime = Date.now();
            console.error(`   ✗ ${step.agent} falló: ${error.message}`);
            return { agent: step.agent, error: error.message };
        }
    });
    const results = await Promise.all(promises);
    // Convertir array a objeto
    return results.reduce((acc, { agent, result, error }) => {
        acc[agent] = error ? { error } : result;
        return acc;
    }, {});
};
/**
 * Ejecuta pasos secuencialmente
 */
exports.expertOrchestratorV2.executeSequential = async function (plan, input) {
    console.log('⏭️  Ejecutando en modo SECUENCIAL...');
    const results = {};
    for (const step of plan.steps) {
        step.status = 'running';
        step.startTime = Date.now();
        try {
            console.log(`   ${step.step}. Ejecutando ${step.agent}...`);
            const result = await exports.expertOrchestratorV2.executeAgent(step.agent, input, results);
            step.status = 'completed';
            step.result = result;
            step.endTime = Date.now();
            results[step.agent] = result;
            console.log(`   ✓ Completado en ${((step.endTime - step.startTime) / 1000).toFixed(2)}s`);
        }
        catch (error) {
            step.status = 'failed';
            step.error = error.message;
            step.endTime = Date.now();
            console.error(`   ✗ Falló: ${error.message}`);
            // Decidir si continuar o abortar
            if (exports.expertOrchestratorV2.isCriticalStep(step.agent)) {
                throw error;
            }
        }
    }
    return results;
};
/**
 * Ejecuta un agente específico
 */
exports.expertOrchestratorV2.executeAgent = async function (agentName, input, previousResults) {
    switch (agentName) {
        case 'expertDiagramGenerator':
            return await expertDiagramGenerator_1.expertDiagramGenerator.process({
                prompt: input.query,
                style: 'class'
            });
        case 'expertDBDesigner':
            if (input.context?.currentDiagram) {
                const parsed = umlParser_1.UMLParser.parseDiagram(input.context.currentDiagram);
                return await expertDBDesigner_1.expertDBDesigner.process({
                    umlDiagram: parsed,
                    mode: 'manual'
                });
            }
            throw new Error('expertDBDesigner requiere diagrama actual');
        case 'expertDiagramEditor':
            if (input.context?.currentDiagram) {
                return await expertDiagramEditor_1.expertDiagramEditor.process({
                    currentDiagram: input.context.currentDiagram,
                    instruction: input.query,
                    context: {}
                });
            }
            throw new Error('expertDiagramEditor requiere diagrama actual');
        case 'expertSpringBootTemplate':
            const diagram = previousResults?.expertDiagramGenerator?.diagramData || input.context?.currentDiagram;
            if (diagram) {
                const parsed = umlParser_1.UMLParser.parseDiagram(diagram);
                return await expertSpringBootTemplate_1.expertSpringBootTemplate.process({
                    umlDiagram: parsed,
                    config: input.context?.preferences || {}
                });
            }
            throw new Error('expertSpringBootTemplate requiere diagrama');
        case 'expertFlutterGenerator':
            const backendZip = previousResults?.expertSpringBootTemplate;
            if (backendZip) {
                return await expertFlutterGenerator_1.expertFlutterGenerator.process({
                    springBootZip: backendZip,
                    config: {}
                });
            }
            throw new Error('expertFlutterGenerator requiere backend generado');
        default:
            throw new Error(`Agente desconocido: ${agentName}`);
    }
};
/**
 * Determina si un paso es crítico
 */
exports.expertOrchestratorV2.isCriticalStep = function (agentName) {
    const criticalAgents = ['expertSpringBootTemplate', 'expertFlutterGenerator'];
    return criticalAgents.includes(agentName);
};
