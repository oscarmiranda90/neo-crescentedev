export type HackathonResult = 'finalist' | 'winner'

export const oliHackathon = {
    // Change only this result to 'winner' once the win is confirmed.
    result: 'finalist' as HackathonResult,
    project: 'OLI',
    challenge: 'BLINKA',
    event: '30X',
    year: 2026,
    team: {
        oscar: 'Oscar Crescente',
        whady: 'Whady',
        whadyUrl: 'https://github.com/Whadyjm',
    },
    eventUrl: 'https://30x.com/',
    liveUrl: 'https://oli-community.ultramare.dev',
    repoUrl: 'https://github.com/Whadyjm/30X_blinka',
}
