import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { wsUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { VideoCamera, VideoCameraSlash, Microphone, MicrophoneSlash, Phone, ArrowLeft } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function VideoRoom() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const localRef = useRef(null);
  const remoteRef = useRef(null);
  const pcRef = useRef(null);
  const wsRef = useRef(null);
  const streamRef = useRef(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [status, setStatus] = useState("Connecting…");
  const initiatorRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    const setup = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (!mounted) { stream.getTracks().forEach(t=>t.stop()); return; }
        streamRef.current = stream;
        if (localRef.current) localRef.current.srcObject = stream;

        const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
        pcRef.current = pc;
        stream.getTracks().forEach(t => pc.addTrack(t, stream));
        pc.ontrack = (ev) => { if (remoteRef.current) remoteRef.current.srcObject = ev.streams[0]; setStatus("Connected"); };
        pc.onicecandidate = (e) => { if (e.candidate && wsRef.current?.readyState===1) wsRef.current.send(JSON.stringify({ type:"ice", candidate: e.candidate })); };
        pc.onconnectionstatechange = () => { if (pc.connectionState==="failed") setStatus("Connection failed"); };

        const ws = new WebSocket(wsUrl(`/ws/rtc/${roomId}`));
        wsRef.current = ws;
        ws.onopen = () => setStatus("Waiting for peer…");
        ws.onmessage = async (ev) => {
          const msg = JSON.parse(ev.data);
          if (msg.type === "joined") {
            // I joined. If a peer already there, I'm initiator
            if (msg.peers > 0) {
              initiatorRef.current = true;
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              ws.send(JSON.stringify({ type:"offer", sdp: offer }));
            }
          } else if (msg.type === "peer-joined") {
            // Other side will send offer
            setStatus("Peer joined");
          } else if (msg.type === "offer") {
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(ans);
            ws.send(JSON.stringify({ type:"answer", sdp: ans }));
          } else if (msg.type === "answer") {
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          } else if (msg.type === "ice" && msg.candidate) {
            try { await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)); } catch {}
          } else if (msg.type === "peer-left") {
            setStatus("Peer left");
            if (remoteRef.current) remoteRef.current.srcObject = null;
          }
        };
        ws.onerror = () => setStatus("Signal error");
      } catch (e) {
        toast.error("Camera/Mic permission required");
        setStatus("Permission denied");
      }
    };
    setup();
    return () => {
      mounted = false;
      try { wsRef.current?.close(); } catch {}
      try { pcRef.current?.close(); } catch {}
      streamRef.current?.getTracks().forEach(t=>t.stop());
    };
  }, [roomId]);

  const toggleMic = () => { const t = streamRef.current?.getAudioTracks()[0]; if (t) { t.enabled = !t.enabled; setMicOn(t.enabled); } };
  const toggleCam = () => { const t = streamRef.current?.getVideoTracks()[0]; if (t) { t.enabled = !t.enabled; setCamOn(t.enabled); } };
  const hangup = () => { nav(-1); };

  return (
    <div className="min-h-screen bg-[#1B3B36] text-white flex flex-col" data-testid="video-room">
      <div className="px-6 py-4 flex items-center justify-between border-b border-white/10">
        <Link to="/" className="flex items-center gap-2 text-white/80 hover:text-white"><ArrowLeft size={18}/> Leave</Link>
        <div className="font-display text-sm">Room: <span className="text-[#9CAF88]">{roomId.slice(0,8)}</span> · {status}</div>
        <div className="text-sm text-white/60">{user?.name}</div>
      </div>
      <div className="flex-1 grid md:grid-cols-2 gap-4 p-6">
        <div className="relative bg-black rounded-2xl overflow-hidden border border-white/10">
          <video ref={remoteRef} autoPlay playsInline className="w-full h-full object-cover"/>
          <div className="absolute top-3 left-3 px-2 py-1 rounded bg-black/40 text-xs">Peer</div>
        </div>
        <div className="relative bg-black rounded-2xl overflow-hidden border border-white/10">
          <video ref={localRef} autoPlay playsInline muted className="w-full h-full object-cover"/>
          <div className="absolute top-3 left-3 px-2 py-1 rounded bg-black/40 text-xs">You</div>
        </div>
      </div>
      <div className="px-6 py-5 flex items-center justify-center gap-3 border-t border-white/10">
        <Button data-testid="toggle-mic" onClick={toggleMic} variant="outline" className="rounded-full border-white/30 bg-white/10 text-white hover:bg-white/20 h-12 w-12 p-0">
          {micOn ? <Microphone size={20}/> : <MicrophoneSlash size={20}/>}
        </Button>
        <Button data-testid="toggle-cam" onClick={toggleCam} variant="outline" className="rounded-full border-white/30 bg-white/10 text-white hover:bg-white/20 h-12 w-12 p-0">
          {camOn ? <VideoCamera size={20}/> : <VideoCameraSlash size={20}/>}
        </Button>
        <Button data-testid="hangup" onClick={hangup} className="rounded-full bg-[#E2725B] hover:bg-[#c95d48] h-12 w-12 p-0">
          <Phone size={20} weight="fill" style={{transform:"rotate(135deg)"}}/>
        </Button>
      </div>
    </div>
  );
}
