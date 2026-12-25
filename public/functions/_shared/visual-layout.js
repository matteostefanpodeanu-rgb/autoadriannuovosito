const textIds = ['hero-kicker','hero-title','hero-accent','hero-description','hero-action','hero-secondary','trust-1','trust-2','trust-3','inventory-kicker','inventory-title','inventory-accent','inventory-description','method-kicker','method-title','method-accent','method-description','method-step-1','method-step-2','method-step-3','contact-kicker','contact-title','contact-accent','contact-description','footer-text'];
const imageIds = ['hero-image-1','hero-image-2','hero-image-3','method-image'];
const sectionIds = ['hero','trust','inventory','method','contact','footer'];
const ids = new Set([...textIds, ...imageIds, ...sectionIds]);
export function sanitizeVisualLayout(input) {
  const result = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return result;
  const order = ['inventory','method','contact'];
  if (Array.isArray(input._order) && input._order.length === 3 && order.every(id => input._order.includes(id))) result._order = [...input._order];
  for (const [id, value] of Object.entries(input)) {
    if (!ids.has(id) || !value || typeof value !== 'object' || Array.isArray(value)) continue;
    const item = {};
    if (textIds.includes(id) && typeof value.text === 'string') item.text = value.text.slice(0, 1000);
    if (imageIds.includes(id) && typeof value.src === 'string' && /^(https:\/\/[^\s]+|\/media\/editorial\/[a-z0-9._-]+|\/api\/media\/[a-f0-9-]{36})$/i.test(value.src)) item.src = value.src.slice(0, 2000);
    if (typeof value.color === 'string' && /^#[0-9a-f]{6}$/i.test(value.color)) item.color = value.color;
    if (sectionIds.includes(id) && typeof value.background === 'string' && /^#[0-9a-f]{6}$/i.test(value.background)) item.background = value.background;
    if (textIds.includes(id) && [400,500,600,700,800].includes(value.weight)) item.weight = value.weight;
    for (const [key, min, max] of [['x',-200,200],['y',-200,200],['scale',0.6,2],['opacity',0.1,1],['positionX',0,100],['positionY',0,100],['brightness',0.5,1.5],['saturation',0,2],['contrast',0.6,1.6],['spacing',20,200],['sceneSeconds',4,20],['cameraZoom',1.02,1.2]]) {
      if (typeof value[key] === 'number' && Number.isFinite(value[key])) item[key] = Math.max(min, Math.min(max, value[key]));
    }
    if (['left','center','right'].includes(value.align)) item.align = value.align;
    if (['default','none','fade','rise','cinema'].includes(value.motion)) item.motion = value.motion;
    if (typeof value.hidden === 'boolean') item.hidden = value.hidden;
    if (Object.keys(item).length) result[id] = item;
  }
  return result;
}
