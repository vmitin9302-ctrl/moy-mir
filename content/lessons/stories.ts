import { quantities } from './quantities.ts'
import { literacy } from './literacy.ts'
import { language } from './language.ts'
import { planet } from './planet.ts'
import { reasoning } from './reasoning.ts'
import { attention } from './attention.ts'
import { feelings } from './feelings.ts'
import { togetherness } from './togetherness.ts'
import { household } from './household.ts'
import { precautions } from './precautions.ts'
import { invention } from './invention.ts'
import { motion } from './motion.ts'
import type { Story } from './steps.ts'
export const stories: Record<string, Story> = {
  ...quantities,
  ...literacy,
  ...language,
  ...planet,
  ...reasoning,
  ...attention,
  ...feelings,
  ...togetherness,
  ...household,
  ...precautions,
  ...invention,
  ...motion,
}
