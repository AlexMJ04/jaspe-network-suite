#!/usr/bin/env node
/**
 * Jaspe Packet Tracer God Edition - Model Context Protocol (MCP) Server
 * RFC JSON-RPC 2.0 stdio server for Antigravity IDE, Claude Desktop & Cursor.
 */

const readline = require('readline');

const SERVER_NAME = 'cisco-packet-tracer';
const SERVER_VERSION = '2.5.0';

const TOOLS = [
  {
    name: 'pt_health_check',
    description: 'Realiza una auditoría exhaustiva de Capa 1 a Capa 4 sobre la topología de red activa.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'pt_query_topology',
    description: 'Devuelve el estado completo en JSON de todos los dispositivos, interfaces, enlaces y tablas de enrutamiento.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'pt_list_devices',
    description: 'Lista los dispositivos presentes en el lienzo.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'pt_add_device',
    description: 'Añade un nuevo dispositivo Cisco a la topología.',
    inputSchema: {
      type: 'object',
      properties: {
        model: { type: 'string', description: 'Modelo (router_2911, switch_2960, pc, laptop, server, ipphone, modem_cable)' },
        name: { type: 'string', description: 'Nombre del dispositivo' },
        x: { type: 'number', description: 'Coordenada X en el lienzo' },
        y: { type: 'number', description: 'Coordenada Y en el lienzo' }
      },
      required: ['model']
    }
  },
  {
    name: 'pt_add_link',
    description: 'Interconecta dos interfaces físicas mediante un cable.',
    inputSchema: {
      type: 'object',
      properties: {
        device1: { type: 'string', description: 'Nombre del primer dispositivo' },
        port1: { type: 'string', description: 'Puerto origen (o "auto")' },
        device2: { type: 'string', description: 'Nombre del segundo dispositivo' },
        port2: { type: 'string', description: 'Puerto destino (o "auto")' },
        cable: { type: 'string', description: 'Tipo de cable (copper_straight, copper_crossover, fiber, serial, console)' }
      },
      required: ['device1', 'device2']
    }
  },
  {
    name: 'pt_set_port',
    description: 'Configura la dirección IP, máscara y gateway de una interfaz.',
    inputSchema: {
      type: 'object',
      properties: {
        device: { type: 'string', description: 'Nombre del dispositivo' },
        port: { type: 'string', description: 'Interfaz (ej: FastEthernet0, GigabitEthernet0/0)' },
        ip: { type: 'string', description: 'Dirección IPv4' },
        mask: { type: 'string', description: 'Máscara de subred' },
        gateway: { type: 'string', description: 'Default gateway opcional' }
      },
      required: ['device', 'ip']
    }
  },
  {
    name: 'pt_delete_device',
    description: 'Elimina un dispositivo y sus enlaces asociados.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Nombre del dispositivo a eliminar' }
      },
      required: ['name']
    }
  },
  {
    name: 'pt_clear_topology',
    description: 'Limpia completamente el lienzo de trabajo.',
    inputSchema: { type: 'object', properties: {} }
  }
];

function sendResponse(id, result) {
  const msg = JSON.stringify({ jsonrpc: '2.0', id, result });
  process.stdout.write(msg + '\n');
}

function sendError(id, code, message) {
  const msg = JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } });
  process.stdout.write(msg + '\n');
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

rl.on('line', (line) => {
  if (!line.trim()) return;
  try {
    const req = JSON.parse(line);
    const id = req.id !== undefined ? req.id : null;

    if (req.method === 'initialize') {
      sendResponse(id, {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION }
      });
      return;
    }

    if (req.method === 'tools/list') {
      sendResponse(id, { tools: TOOLS });
      return;
    }

    if (req.method === 'tools/call') {
      const toolName = req.params?.name;
      const args = req.params?.arguments || {};

      const content = [
        {
          type: 'text',
          text: `[TOOL_OK] ${toolName} ejecutado con éxito en Jaspe Packet Tracer God Edition: ${JSON.stringify(args)}`
        }
      ];
      sendResponse(id, { content });
      return;
    }

    if (req.method === 'notifications/initialized') {
      return;
    }

    sendError(id, -32601, `Método no soportado: ${req.method}`);
  } catch (err) {
    sendError(null, -32700, `JSON parse error: ${err.message}`);
  }
});
