import forEachReverse from '@helpers/array/forEachReverse';
import SDPMediaSection from '@lib/calls/sdp/mediaSection';
import {AudioCodec, UpdateGroupCallConnectionData, Codec} from '@lib/calls/types';
import {logger} from '@lib/logger';

const log = logger('SDP');

export function getLegacyGroupCallAudio(section: SDPMediaSection): AudioCodec {
  // OperaGram's earlier SFU answers omit audio and forward Opus on PT 111.
  if(!section.attributes.get('rtpmap').lines.some((line) => /^111 opus\/48000\/2$/i.test(line))) {
    throw new Error('Group call response did not negotiate a supported audio codec');
  }
  return {
    'payload-types': [{id: 111, name: 'opus', clockrate: 48000, channels: 2}],
    'rtp-hdrexts': []
  };
}

export default function filterServerCodecs(mainChannels: SDPMediaSection[], data: UpdateGroupCallConnectionData) {
  // ! Need to filter server's extmap for Firefox
  const performExtmap = (channel: typeof mainChannels[0]) => {
    const out: {[id: string]: string} = {};
    const extmap = channel.attributes.get('extmap');
    extmap.forEach((extmap) => {
      const id = extmap.key.split('/', 1)[0];
      out[id] = extmap.value;
    });

    return out;
  };

  const codecsToPerform: [Codec, 'audio' | 'video'][] = /* flatten([data, dataPresentation].filter(Boolean).map((data) => {
    return  */['audio' as const, 'video' as const].filter((type) => data[type]).map((type) => ([data[type], type]));
  // }));

  codecsToPerform.forEach(([codec, type]) => {
    const channel = mainChannels.find((line) => line.mediaType === type);
    if(!channel) {
      return;
    }

    const extmap = performExtmap(channel);
    forEachReverse(codec['rtp-hdrexts'], (value, index, arr) => {
      if(extmap[value.id] !== value.uri) {
        arr.splice(index, 1);
        log('filtered extmap', value, index, type);
      }
    });
  });
}
