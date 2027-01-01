// Icone 3D generate per le funzioni cliccabili della dashboard.
// Le funzioni "In arrivo" usano le icone Lucide allargate (nessuna voce qui).

import wordhunt from "@/assets/icons3d/wordhunt.png";
import cruciverba from "@/assets/icons3d/cruciverba.png";
import sudoku from "@/assets/icons3d/sudoku.png";
import scacchi from "@/assets/icons3d/scacchi.png";
import promemoria from "@/assets/icons3d/promemoria.png";
import sveglie from "@/assets/icons3d/sveglie.png";
import cucu from "@/assets/icons3d/cucu.png";
import routine from "@/assets/icons3d/routine.png";
import meteo from "@/assets/icons3d/meteo.png";
import calendario from "@/assets/icons3d/calendario.png";
import musica from "@/assets/icons3d/musica.png";
import spesa from "@/assets/icons3d/spesa.png";
import storie from "@/assets/icons3d/storie.png";
import timer from "@/assets/icons3d/timer.png";
import worldalert from "@/assets/icons3d/worldalert.png";
import foto from "@/assets/icons3d/foto.png";
import video from "@/assets/icons3d/video.png";
import fedeltaAsset from "@/assets/icons3d/fedelta-3d.png.asset.json";
import parla from "@/assets/icons3d/parla.png";
import localaiAsset from "@/assets/icons3d/localai.png.asset.json";
import agenda from "@/assets/icons3d/agenda.png";
import avvocato from "@/assets/icons3d/avvocato.png.asset.json";
import consigliAsset from "@/assets/icons3d/consigli.png.asset.json";
import faq from "@/assets/icons3d/faq.png";
import voicesuiteAsset from "@/assets/icons3d/voicesuite.png.asset.json";
import chiama from "@/assets/icons3d/chiama.png";
import uazap from "@/assets/icons3d/uazap.png";
import traduttoreAsset from "@/assets/icons3d/traduttore.png.asset.json";
import flightawar3dAsset from "@/assets/icons3d/flightawar-3d.png.asset.json";
import socials from "@/assets/icons3d/socials.png";
import sport from "@/assets/icons3d/sport.png";
import backup from "@/assets/icons3d/backup.png";
import erediAsset from "@/assets/icons3d/eredi.png.asset.json";
import lavoraAsset from "@/assets/icons3d/lavora.png.asset.json";
import linguaAsset from "@/assets/icons3d/lingua-flags.png.asset.json";
import profiloAsset from "@/assets/icons3d/profilo.png.asset.json";
import aviEProleAsset from "@/assets/icons3d/avi-e-prole-3d-v2.png.asset.json";
import temaAsset from "@/assets/icons3d/tema.png.asset.json";
import timeMachineAsset from "@/assets/icons3d/time-machine-3d.jpg.asset.json";
import documenti3dAsset from "@/assets/icons3d/documenti-3d.jpg.asset.json";
import cassaforte from "@/assets/icons3d/cassaforte.png";
import spesaSmart from "@/assets/icons3d/spesa-smart-3d.jpg";
import telfy from "@/assets/icons3d/telfy.png";
import personale from "@/assets/icons3d/personale.png.asset.json";
import teramemory from "@/assets/icons3d/teramemory.png.asset.json";

export const functionIcons3d: Record<string, string> = {
  "Personale": personale.url,
  // Giochi
  "Word Hunt": wordhunt,
  "Cruciverba": cruciverba,
  "Sudoku": sudoku,
  "Scacchi": scacchi,
  // Ogni giorno
  "Promemoria": promemoria,
  "Sveglie": sveglie,
  "Cucù": cucu,
  "Routine": routine,
  "Meteo": meteo,
  "Mio Calendario": calendario,
  "Musica": musica,
  "Spesa": spesa,
  "Storie": storie,
  "Timer": timer,
  "Globe Alert": worldalert,
  "Foto": foto,
  "Video": video,
  "Carte Fedeltà": fedeltaAsset.url,
  "Time Machine": timeMachineAsset.url,
  "Telfy": telfy,
  // Funzioni A.I.
  "Parlo con me stesso": parla,
  "AI in locale": localaiAsset.url,
  "Agenda AI": agenda,
  "Avvocato AI": avvocato.url,
  "Consigli": consigliAsset.url,
  "F.A.Q.": faq,
  "Addestrami": voicesuiteAsset.url,
  // Attrezzi
  "Chiama": chiama,
  "VideoChiama con Uazap": uazap,
  "Traduttore": traduttoreAsset.url,
  "FlightAware": flightawar3dAsset.url,
  "TeraMemory": teramemory.url,
  "Socials": socials,
  "Sport": sport,
  "Spazio e Backup": backup,
  // Impostazioni
  "Eredi": erediAsset.url,
  "Lavora con noi": lavoraAsset.url,
  "Lingua": linguaAsset.url,
  "Profilo": profiloAsset.url,
  "Documenti": documenti3dAsset.url,
  "Spesa Smart": spesaSmart,
  "Cassaforte": cassaforte,
  "Avi e Prole": aviEProleAsset.url,
  "Tema": temaAsset.url,
};
