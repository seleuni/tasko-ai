// src/htmlServer.js
import http from "node:http";
import { readFile } from "node:fs/promises";

//브라우저가 이 서버 주소를 열면 public 폴더의 HMTL 파일 하나를 돌려준다
export function createHtmlServer(fileName){
  return http.createServer(async (_req, res) => {
    const html = await readFile(new  URL(`../public/${fileName}`, import.meta.url));
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8"});
    res.end(html);
  });
}