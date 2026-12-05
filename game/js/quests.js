// The quest chain that teaches the loop in order: repair the ship, survey
// the neighborhood, break a guardian, build modules, light the beacon.

export const QUESTS = [
  {
    id: 'repair',
    title: 'Repair the Emberstar',
    desc: 'Repair 3 ship systems (land, harvest, press B)',
    progress: (s) => [s.counters.repairs, 3],
    done: (s) => s.counters.repairs >= 3,
    reward: 40,
  },
  {
    id: 'survey',
    title: 'Survey the neighborhood',
    desc: 'Scan 3 planets with [F]',
    progress: (s) => [s.counters.scans, 3],
    done: (s) => s.counters.scans >= 3,
    reward: 40,
  },
  {
    id: 'arm',
    title: 'Break a guard',
    desc: 'Destroy 1 guardian ship',
    progress: (s) => [s.counters.guardianKills, 1],
    done: (s) => s.counters.guardianKills >= 1,
    reward: 60,
  },
  {
    id: 'build',
    title: 'Build for the long haul',
    desc: 'Build 2 ship modules',
    progress: (s) => [s.counters.modulesBuilt, 2],
    done: (s) => s.counters.modulesBuilt >= 2,
    reward: 60,
  },
  {
    id: 'beacon',
    title: 'Light the beacon',
    desc: 'Build the Star Drive, then the Extraction Beacon',
    progress: (s) => [(s.modules.stardrive ? 1 : 0) + (s.modules.beacon ? 1 : 0), 2],
    done: (s) => !!s.modules.beacon,
    reward: 100,
  },
];

export function checkQuests(state, hooks) {
  const quest = QUESTS[state.questIndex];
  if (!quest || !quest.done(state)) return;
  state.questIndex++;
  if (hooks) {
    hooks.log(`Quest complete: ${quest.title}. +${quest.reward} XP.`, 'discovery');
    hooks.banner('QUEST COMPLETE', quest.title, '#ffd76a');
    hooks.sfx('discovery');
    hooks.xp(quest.reward);
  }
  checkQuests(state, hooks);
}
