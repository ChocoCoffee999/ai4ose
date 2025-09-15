import { useEffect, useState } from 'react';
import {
  Room,
  RemoteTrackPublication,
  RemoteVideoTrack,
  RemoteAudioTrack,
  RoomEvent,
} from 'livekit-client';

type RemotePlayer = {
  participantIdentity: string;
  track: RemoteVideoTrack | null;
  audioTrack: RemoteAudioTrack | null;
};

export const useRemotePlayers = (room: Room | null) => {
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayer[]>([]);

  useEffect(() => {
    if (!room) return;

    const refresh = () => {
      const list: RemotePlayer[] = [];

      room.participants.forEach((p) => {
        const camPub = Array.from(p.videoTracks.values()).find(
          (pub) => pub.source === 'camera',
        ) as RemoteTrackPublication | undefined;

        const audioPub = Array.from(p.audioTracks.values()).find(
          (pub) => pub.kind === 'audio',
        ) as RemoteTrackPublication | undefined;

        list.push({
          participantIdentity: p.identity,
          track: camPub?.isSubscribed && !camPub.isMuted ? (camPub.videoTrack as RemoteVideoTrack) : null,
          audioTrack: audioPub?.isSubscribed && !audioPub.isMuted ? (audioPub.audioTrack as RemoteAudioTrack) : null,
        });
      });

      setRemotePlayers(list);
    };

    refresh();

    const events = [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,
      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,
    ] as const;

    events.forEach((e) => room.on(e, refresh));

    return () => {
      events.forEach((e) => room.off(e, refresh));
    };
  }, [room]);

  return remotePlayers;
};
