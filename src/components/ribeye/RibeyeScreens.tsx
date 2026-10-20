import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import mealsLight from '@/assets/ribeye/meals-light.webp'
import mealsDark from '@/assets/ribeye/meals-dark.webp'
import trainingLight from '@/assets/ribeye/training-light.webp'
import trainingDark from '@/assets/ribeye/training-dark.webp'
import mentalLight from '@/assets/ribeye/mental-light.webp'
import mentalDark from '@/assets/ribeye/mental-dark.webp'
import universityLight from '@/assets/ribeye/university-light.webp'
import universityDark from '@/assets/ribeye/university-dark.webp'

const screens = [
    { title: 'Meal Tracker', description: 'Photos, recipes, and your daily food diary.', light: mealsLight, dark: mealsDark },
    { title: 'Training', description: 'Your plan, workouts, and exercise library.', light: trainingLight, dark: trainingDark },
    { title: 'Mental State', description: 'A daily check-in for mood and energy.', light: mentalLight, dark: mentalDark },
    { title: 'T-Rex University', description: 'Carnivore lessons with your companion.', light: universityLight, dark: universityDark },
]

export default function RibeyeScreens() {
    const [dark, setDark] = useState(false)

    return (
        <section id="screens" className="ribeye-screens py-20" aria-labelledby="ribeye-screens-title">
            <div className="container mx-auto px-6">
                <div className="ribeye-screens__heading">
                    <div>
                        <h2 id="ribeye-screens-title" className="text-3xl md:text-5xl font-bold mb-4">A closer look at RibEye.</h2>
                        <p className="text-xl text-white/70">Your meals, movement, and daily check-ins, all together.</p>
                    </div>
                    <div className="ribeye-screens__appearance" role="group" aria-label="Screenshot appearance">
                        <button type="button" aria-pressed={!dark} onClick={() => setDark(false)}><Sun size={16} aria-hidden="true" /> Light</button>
                        <button type="button" aria-pressed={dark} onClick={() => setDark(true)}><Moon size={16} aria-hidden="true" /> Dark</button>
                    </div>
                </div>
                <div className="ribeye-screens__gallery" tabIndex={0} role="region" aria-label="RibEye app screenshots; scroll to explore">
                    {screens.map(screen => (
                        <figure key={screen.title} className="ribeye-screens__item">
                            <img src={dark ? screen.dark : screen.light} alt={`RibEye ${screen.title} screen in ${dark ? 'dark' : 'light'} mode`} width={600} height={1074} loading="lazy" decoding="async" />
                            <figcaption>
                                <h3 className="text-xl font-bold mt-5 mb-2">{screen.title}</h3>
                                <p className="text-white/70">{screen.description}</p>
                            </figcaption>
                        </figure>
                    ))}
                </div>
            </div>
        </section>
    )
}
