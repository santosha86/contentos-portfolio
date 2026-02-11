/**
 * Phase 2 - Unit Tests for Onboarding Library
 *
 * Tests the onboarding types, constants, and helper functions.
 */

import {
  ONBOARDING_STEPS,
  PERSONAS,
  THEME_TEMPLATES,
  VOICE_TONES,
  VOICE_STYLES,
  DEFAULT_VOICE_BY_PERSONA,
  getNextStep,
  getPreviousStep,
  getStepNumber,
  isStepOptional,
  getStepConfig,
  getPersona,
  getSuggestedThemes,
  getAllThemes,
  getContextQuestions,
  isStepBefore,
  validateStepAccess,
  type OnboardingStep,
  type PersonaType,
} from '@/lib/onboarding'

describe('Onboarding Constants', () => {
  describe('ONBOARDING_STEPS', () => {
    it('should have 7 steps', () => {
      expect(ONBOARDING_STEPS).toHaveLength(7)
    })

    it('should have correct step order', () => {
      const stepIds = ONBOARDING_STEPS.map(s => s.id)
      expect(stepIds).toEqual([
        'profile',
        'persona',
        'themes',
        'context',
        'schedule',
        'voice',
        'complete',
      ])
    })

    it('should have correct optional flags', () => {
      const optionalSteps = ONBOARDING_STEPS.filter(s => s.optional).map(s => s.id)
      expect(optionalSteps).toEqual(['schedule', 'voice'])
    })

    it('should have valid paths for all steps', () => {
      ONBOARDING_STEPS.forEach(step => {
        expect(step.path).toBe(`/onboarding/${step.id}`)
      })
    })

    it('should have sequential order numbers', () => {
      ONBOARDING_STEPS.forEach((step, index) => {
        expect(step.order).toBe(index + 1)
      })
    })

    it('should have title and description for all steps', () => {
      ONBOARDING_STEPS.forEach(step => {
        expect(step.title).toBeTruthy()
        expect(step.description).toBeTruthy()
      })
    })
  })

  describe('PERSONAS', () => {
    it('should have 4 personas', () => {
      expect(PERSONAS).toHaveLength(4)
    })

    it('should have correct persona IDs', () => {
      const personaIds = PERSONAS.map(p => p.id)
      expect(personaIds).toEqual([
        'thought-leader',
        'builder',
        'career-professional',
        'personal-brand',
      ])
    })

    it('should have required fields for all personas', () => {
      PERSONAS.forEach(persona => {
        expect(persona.id).toBeTruthy()
        expect(persona.name).toBeTruthy()
        expect(persona.tagline).toBeTruthy()
        expect(persona.description).toBeTruthy()
        expect(persona.icon).toBeTruthy()
        expect(persona.suggestedThemes).toBeInstanceOf(Array)
        expect(persona.contextQuestions).toBeInstanceOf(Array)
        expect(persona.contextQuestions.length).toBeGreaterThanOrEqual(3)
      })
    })

    it('should have unique icons for each persona', () => {
      const icons = PERSONAS.map(p => p.icon)
      const uniqueIcons = new Set(icons)
      expect(uniqueIcons.size).toBe(icons.length)
    })
  })

  describe('THEME_TEMPLATES', () => {
    it('should have at least 10 themes', () => {
      expect(THEME_TEMPLATES.length).toBeGreaterThanOrEqual(10)
    })

    it('should have unique theme IDs', () => {
      const ids = THEME_TEMPLATES.map(t => t.id)
      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(ids.length)
    })

    it('should have required fields for all themes', () => {
      THEME_TEMPLATES.forEach(theme => {
        expect(theme.id).toBeTruthy()
        expect(theme.name).toBeTruthy()
        expect(theme.description).toBeTruthy()
        expect(theme.suggestedFor).toBeInstanceOf(Array)
        expect(theme.suggestedFor.length).toBeGreaterThan(0)
        expect(theme.exampleTopics).toBeTruthy()
        expect(theme.hashtags).toBeTruthy()
      })
    })

    it('should have valid persona references in suggestedFor', () => {
      const validPersonaIds = PERSONAS.map(p => p.id)
      THEME_TEMPLATES.forEach(theme => {
        theme.suggestedFor.forEach(personaId => {
          expect(validPersonaIds).toContain(personaId)
        })
      })
    })
  })

  describe('VOICE_TONES', () => {
    it('should have at least 5 tone options', () => {
      expect(VOICE_TONES.length).toBeGreaterThanOrEqual(5)
    })

    it('should have required fields', () => {
      VOICE_TONES.forEach(tone => {
        expect(tone.id).toBeTruthy()
        expect(tone.label).toBeTruthy()
        expect(tone.description).toBeTruthy()
      })
    })
  })

  describe('VOICE_STYLES', () => {
    it('should have at least 4 style options', () => {
      expect(VOICE_STYLES.length).toBeGreaterThanOrEqual(4)
    })

    it('should have required fields', () => {
      VOICE_STYLES.forEach(style => {
        expect(style.id).toBeTruthy()
        expect(style.label).toBeTruthy()
        expect(style.description).toBeTruthy()
      })
    })
  })

  describe('DEFAULT_VOICE_BY_PERSONA', () => {
    it('should have defaults for all personas', () => {
      const personaIds: PersonaType[] = ['thought-leader', 'builder', 'career-professional']
      personaIds.forEach(id => {
        expect(DEFAULT_VOICE_BY_PERSONA[id]).toBeDefined()
        expect(DEFAULT_VOICE_BY_PERSONA[id].tone).toBeTruthy()
      })
    })
  })
})

describe('Onboarding Helper Functions', () => {
  describe('getNextStep', () => {
    it('should return next step for profile', () => {
      expect(getNextStep('profile')).toBe('persona')
    })

    it('should return next step for persona', () => {
      expect(getNextStep('persona')).toBe('themes')
    })

    it('should return next step for themes', () => {
      expect(getNextStep('themes')).toBe('context')
    })

    it('should return next step for context', () => {
      expect(getNextStep('context')).toBe('schedule')
    })

    it('should return next step for schedule', () => {
      expect(getNextStep('schedule')).toBe('voice')
    })

    it('should return next step for voice', () => {
      expect(getNextStep('voice')).toBe('complete')
    })

    it('should return null for complete (last step)', () => {
      expect(getNextStep('complete')).toBeNull()
    })

    it('should return null for invalid step', () => {
      expect(getNextStep('invalid' as OnboardingStep)).toBeNull()
    })
  })

  describe('getPreviousStep', () => {
    it('should return null for profile (first step)', () => {
      expect(getPreviousStep('profile')).toBeNull()
    })

    it('should return profile for persona', () => {
      expect(getPreviousStep('persona')).toBe('profile')
    })

    it('should return persona for themes', () => {
      expect(getPreviousStep('themes')).toBe('persona')
    })

    it('should return themes for context', () => {
      expect(getPreviousStep('context')).toBe('themes')
    })

    it('should return context for schedule', () => {
      expect(getPreviousStep('schedule')).toBe('context')
    })

    it('should return schedule for voice', () => {
      expect(getPreviousStep('voice')).toBe('schedule')
    })

    it('should return voice for complete', () => {
      expect(getPreviousStep('complete')).toBe('voice')
    })

    it('should return null for invalid step', () => {
      expect(getPreviousStep('invalid' as OnboardingStep)).toBeNull()
    })
  })

  describe('getStepNumber', () => {
    it('should return 1 for profile', () => {
      expect(getStepNumber('profile')).toBe(1)
    })

    it('should return 2 for persona', () => {
      expect(getStepNumber('persona')).toBe(2)
    })

    it('should return 3 for themes', () => {
      expect(getStepNumber('themes')).toBe(3)
    })

    it('should return 4 for context', () => {
      expect(getStepNumber('context')).toBe(4)
    })

    it('should return 5 for schedule', () => {
      expect(getStepNumber('schedule')).toBe(5)
    })

    it('should return 6 for voice', () => {
      expect(getStepNumber('voice')).toBe(6)
    })

    it('should return 7 for complete', () => {
      expect(getStepNumber('complete')).toBe(7)
    })

    it('should return 0 for invalid step', () => {
      expect(getStepNumber('invalid' as OnboardingStep)).toBe(0)
    })
  })

  describe('isStepOptional', () => {
    it('should return false for required steps', () => {
      expect(isStepOptional('profile')).toBe(false)
      expect(isStepOptional('persona')).toBe(false)
      expect(isStepOptional('themes')).toBe(false)
      expect(isStepOptional('context')).toBe(false)
      expect(isStepOptional('complete')).toBe(false)
    })

    it('should return true for optional steps', () => {
      expect(isStepOptional('schedule')).toBe(true)
      expect(isStepOptional('voice')).toBe(true)
    })

    it('should return false for invalid step', () => {
      expect(isStepOptional('invalid' as OnboardingStep)).toBe(false)
    })
  })

  describe('getStepConfig', () => {
    it('should return config for valid step', () => {
      const config = getStepConfig('profile')
      expect(config).toBeDefined()
      expect(config?.id).toBe('profile')
      expect(config?.title).toBe('Your Profile')
      expect(config?.path).toBe('/onboarding/profile')
    })

    it('should return undefined for invalid step', () => {
      expect(getStepConfig('invalid' as OnboardingStep)).toBeUndefined()
    })
  })

  describe('getPersona', () => {
    it('should return persona for thought-leader', () => {
      const persona = getPersona('thought-leader')
      expect(persona).toBeDefined()
      expect(persona?.name).toBe('Thought Leader')
    })

    it('should return persona for builder', () => {
      const persona = getPersona('builder')
      expect(persona).toBeDefined()
      expect(persona?.name).toBe('Builder')
    })

    it('should return persona for career-professional', () => {
      const persona = getPersona('career-professional')
      expect(persona).toBeDefined()
      expect(persona?.name).toBe('Career Professional')
    })

    it('should return undefined for invalid persona', () => {
      expect(getPersona('invalid' as PersonaType)).toBeUndefined()
    })
  })

  describe('getSuggestedThemes', () => {
    it('should return themes for thought-leader', () => {
      const themes = getSuggestedThemes('thought-leader')
      expect(themes.length).toBeGreaterThan(0)
      themes.forEach(theme => {
        expect(theme.suggestedFor).toContain('thought-leader')
      })
    })

    it('should return themes for builder', () => {
      const themes = getSuggestedThemes('builder')
      expect(themes.length).toBeGreaterThan(0)
      themes.forEach(theme => {
        expect(theme.suggestedFor).toContain('builder')
      })
    })

    it('should return themes for career-professional', () => {
      const themes = getSuggestedThemes('career-professional')
      expect(themes.length).toBeGreaterThan(0)
      themes.forEach(theme => {
        expect(theme.suggestedFor).toContain('career-professional')
      })
    })

    it('should return empty array for invalid persona', () => {
      const themes = getSuggestedThemes('invalid' as PersonaType)
      expect(themes).toEqual([])
    })
  })

  describe('getAllThemes', () => {
    it('should return all themes', () => {
      const themes = getAllThemes()
      expect(themes).toEqual(THEME_TEMPLATES)
    })
  })

  describe('getContextQuestions', () => {
    it('should return questions for thought-leader', () => {
      const questions = getContextQuestions('thought-leader')
      expect(questions.length).toBeGreaterThanOrEqual(3)
      questions.forEach(q => {
        expect(typeof q).toBe('string')
        expect(q.length).toBeGreaterThan(0)
      })
    })

    it('should return questions for builder', () => {
      const questions = getContextQuestions('builder')
      expect(questions.length).toBeGreaterThanOrEqual(3)
    })

    it('should return questions for career-professional', () => {
      const questions = getContextQuestions('career-professional')
      expect(questions.length).toBeGreaterThanOrEqual(3)
    })

    it('should return empty array for invalid persona', () => {
      const questions = getContextQuestions('invalid' as PersonaType)
      expect(questions).toEqual([])
    })
  })

  describe('isStepBefore', () => {
    it('should return true when step is before target', () => {
      expect(isStepBefore('profile', 'persona')).toBe(true)
      expect(isStepBefore('profile', 'complete')).toBe(true)
      expect(isStepBefore('themes', 'voice')).toBe(true)
    })

    it('should return false when step is after target', () => {
      expect(isStepBefore('persona', 'profile')).toBe(false)
      expect(isStepBefore('complete', 'profile')).toBe(false)
      expect(isStepBefore('voice', 'themes')).toBe(false)
    })

    it('should return false when step equals target', () => {
      expect(isStepBefore('profile', 'profile')).toBe(false)
      expect(isStepBefore('complete', 'complete')).toBe(false)
    })
  })

  describe('validateStepAccess', () => {
    it('should allow access to current step', () => {
      expect(validateStepAccess('profile', 'profile')).toBe(true)
      expect(validateStepAccess('themes', 'themes')).toBe(true)
    })

    it('should allow access to previous steps', () => {
      expect(validateStepAccess('profile', 'themes')).toBe(true)
      expect(validateStepAccess('persona', 'complete')).toBe(true)
    })

    it('should deny access to future steps', () => {
      expect(validateStepAccess('themes', 'profile')).toBe(false)
      expect(validateStepAccess('complete', 'persona')).toBe(false)
    })
  })
})
