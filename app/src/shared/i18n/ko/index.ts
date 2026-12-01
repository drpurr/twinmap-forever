// 한국어 Twinmap: the notes on every key are in en/.
import app from './app'
import map from './map'
import items from './items'
import auction from './auction'
import settings from './settings'

export default {
  common: {
    close: '닫기',
  },
  // The game writes yards as 미터, attached to the number (GS SPELL_RANGE).
  units: {
    yards: '{n}미터',
    metres: '{n}미터',
  },
  news: {
    title: 'Twinmap의 새로운 기능',
    updatedFrom: '{version}에서 업데이트되었습니다.',
    again: '다시 보기: {settings}, {button}',
    button: '새로운 기능',
    changed: '변경',
    fixed: '수정',
    done: '확인',
    goTo: '{name} 열기',
  },

  language: {
    step: '언어',
    title: '언어 선택',
    intro: 'Twinmap의 언어입니다. 게임에서 가져온 이름(지역, NPC, 아이템)은 게임 언어 그대로 표시됩니다.',
    game: '게임 언어',
    later: '설정에서 언제든지 바꿀 수 있습니다.',
    // Shown in Korean, so "your language" is named.
    newTitle: '이제 Twinmap을 한국어로 사용할 수 있습니다',
    newIntro: 'Twinmap의 언어를 선택하십시오. 선택하지 않으면 영어로 유지됩니다.',
    done: '완료',
    label: 'Twinmap 언어',
    hint: '바로 적용됩니다. 게임에서 가져온 이름은 게임 언어 그대로 표시됩니다.',
  },
  app,
  map,
  items,
  auction,
  settings,
}
