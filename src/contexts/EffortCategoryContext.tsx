import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import type { EffortCategory } from '../lib/types'

interface EffortCategoryContextValue {
  categories: EffortCategory[]
  loading: boolean
  addCategory: (name: string, color: string) => Promise<void>
  updateCategory: (id: string, updates: Partial<Pick<EffortCategory, 'name' | 'color' | 'description' | 'sort_order'>>) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
  reorderCategories: (ids: string[]) => Promise<void>
  getCategoryById: (id: string) => EffortCategory | undefined
}

const EffortCategoryContext = createContext<EffortCategoryContextValue | undefined>(undefined)

function injectCssVariables(categories: EffortCategory[]) {
  const root = document.documentElement
  for (const cat of categories) {
    const cssName = `--effort-${cat.name.toLowerCase().replace(/\s+/g, '-')}`
    root.style.setProperty(cssName, cat.color)
  }
}

export function EffortCategoryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [categories, setCategories] = useState<EffortCategory[]>([])
  const [loading, setLoading] = useState(true)

  const fetchCategories = useCallback(async () => {
    if (!user) return

    const { data, error } = await supabase
      .from('effort_categories')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order')

    if (error) {
      console.error('Failed to fetch effort categories:', error)
      return
    }

    setCategories(data)
    injectCssVariables(data)
    setLoading(false)
  }, [user])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  const addCategory = async (name: string, color: string) => {
    if (!user) return

    const maxOrder = categories.reduce((max, c) => Math.max(max, c.sort_order), -1)

    const { error } = await supabase
      .from('effort_categories')
      .insert({ user_id: user.id, name, color, sort_order: maxOrder + 1 })

    if (error) {
      console.error('Failed to add effort category:', error)
      return
    }

    await fetchCategories()
  }

  const updateCategory = async (
    id: string,
    updates: Partial<Pick<EffortCategory, 'name' | 'color' | 'description' | 'sort_order'>>,
  ) => {
    const { error } = await supabase
      .from('effort_categories')
      .update(updates)
      .eq('id', id)

    if (error) {
      console.error('Failed to update effort category:', error)
      return
    }

    await fetchCategories()
  }

  const deleteCategory = async (id: string) => {
    const { error } = await supabase
      .from('effort_categories')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Failed to delete effort category:', error)
      return
    }

    await fetchCategories()
  }

  const reorderCategories = async (ids: string[]) => {
    const updates = ids.map((id, index) => ({ id, sort_order: index }))

    for (const update of updates) {
      await supabase
        .from('effort_categories')
        .update({ sort_order: update.sort_order })
        .eq('id', update.id)
    }

    await fetchCategories()
  }

  const getCategoryById = (id: string) => categories.find(c => c.id === id)

  return (
    <EffortCategoryContext.Provider
      value={{ categories, loading, addCategory, updateCategory, deleteCategory, reorderCategories, getCategoryById }}
    >
      {children}
    </EffortCategoryContext.Provider>
  )
}

export function useEffortCategories(): EffortCategoryContextValue {
  const context = useContext(EffortCategoryContext)
  if (!context) {
    throw new Error('useEffortCategories must be used within an EffortCategoryProvider')
  }
  return context
}
