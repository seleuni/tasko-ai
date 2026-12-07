import './style.css'
import { setupHiDpiCanvas, drawBoardBackground } from './render.js';
import { pixelToIntersection } from './board.js';

const canvas = document.querySelector("#omokCanvas");
const ctx = setupHiDpiCanvas(canvas);
let hoverPoint = null;

//마우스이벤트 캔버스 안에서 마우스 이동 시 
canvas.addEventListener("mousemove", 
  (event)=> {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    hoverPoint = pixelToIntersection(x,y);
    render();
}
);

//마우스이벤트 캔버스 밖으로 마우스 이동 시
canvas.addEventListener("mouseleave", 
  (event)=> {
    hoverPoint= null;
    render();
} 
);
function render(){
   drawBoardBackground(ctx, hoverPoint);
}

render();

