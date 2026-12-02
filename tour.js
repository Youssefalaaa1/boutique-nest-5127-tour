const rooms = { living: 'Living & dining', kitchen: 'Kitchenette', bedroom: 'Bedroom', bathroom: 'Bathroom' };
const el = id => document.getElementById(id);
const warmed = new Set();
let viewer;
function selectRoom(id) {
  el('room').textContent = rooms[id];
  document.querySelectorAll('nav button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.room === id)));
  el('pano').style.backgroundImage = 'url('+id+'.webp)';
}
// Angles locate walkable approaches in each equirectangular panorama.
const routes = {
  living: [['kitchen', 23, -30, 170], ['bedroom', 100, -17, 0], ['bathroom', 79, -14, 0]],
  kitchen: [['living', -31, -25, -120]],
  bedroom: [['living', 139, -20, -120]],
  bathroom: [['living', 108, -20, -120]]
};
const scenes = {};
for (const [id,label] of Object.entries(rooms)) {
  scenes[id] = {type:'equirectangular',panorama:id+'.webp',hfov:100,pitch:0,yaw:0,hotSpots:routes[id].map(([dest,yaw,pitch,targetYaw]) => ({type:"scene",sceneId:dest,text:rooms[dest],yaw,pitch,targetYaw,targetPitch:0}))};
  const button = document.createElement('button');
  button.textContent = label;
  button.dataset.room = id;
  button.onclick = () => { if (viewer && viewer.getScene() !== id) viewer.loadScene(id); else if (!viewer) selectRoom(id); };
  document.querySelector('nav').append(button);
  const card = document.createElement('button');
  card.className = 'card';
  card.setAttribute('aria-label', label);
  const photo = document.createElement('img');
  photo.src = 'photo-' + id + '.webp';
  photo.alt = '';
  card.append(photo, document.createTextNode(label));
  card.onclick = () => enterRoom(id, card);
  el('cards').append(card);
}
function fallback() {
  if (viewer) viewer.destroy();
  viewer = null;
  el('hint').textContent = 'Panoramic image preview · Select a room to move';
}
let opener;
el('enter').onclick = () => enterRoom('living', el('enter'));
function enterRoom(id, trigger) {
  opener = trigger;
  el('overview').hidden = true;
  el('tour').hidden = false;
  selectRoom(id);
  el('hint').textContent = 'Drag to look around · Tap an arrow to move';
  try {
    viewer = pannellum.viewer('pano',{default:{firstScene:id,sceneFadeDuration:1,autoLoad:true,showFullscreenCtrl:false,minHfov:45,maxHfov:115,showControls:true},scenes});
    viewer.on('scenechange',selectRoom);
    viewer.on('error',fallback);
    viewer.on('load', () => {
      if (navigator.connection?.saveData) return;
      for (const name of Object.keys(rooms)) {
        if (name === id || warmed.has(name)) continue;
        warmed.add(name);
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'image';
        link.href = name + '.webp';
        document.head.append(link);
      }
    });
  } catch { fallback(); }
  el('back').focus();
};
el('back').onclick = () => {
  if (viewer) viewer.destroy();
  viewer = null;
  el('tour').hidden = true;
  el('overview').hidden = false;
  opener.focus();
};
