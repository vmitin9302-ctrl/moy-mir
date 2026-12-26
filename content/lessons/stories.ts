import { quantities } from './quantities'
import { literacy } from './literacy'
import { language } from './language'
import { planet } from './planet'
import { reasoning } from './reasoning'
import { attention } from './attention'
import { feelings } from './feelings'
import { togetherness } from './togetherness'
import { household } from './household'
import { precautions } from './precautions'
import { invention } from './invention'
import { motion } from './motion'
import type { Story } from './steps'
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
