import { useState } from 'react'
import { useEffortCategories } from '../../contexts/EffortCategoryContext'
import type { EffortCategory } from '../../lib/types'

function CategoryRow({ category }: { category: EffortCategory }) {
  const { updateCategory, deleteCategory } = useEffortCategories()
  const [name, setName] = useState(category.name)
  const [color, setColor] = useState(category.color)
  const [description, setDescription] = useState(category.description ?? '')
  const [editing, setEditing] = useState(false)

  const handleSave = async () => {
    await updateCategory(category.id, { name, color, description: description || null })
    setEditing(false)
  }

  const handleCancel = () => {
    setName(category.name)
    setColor(category.color)
    setDescription(category.description ?? '')
    setEditing(false)
  }

  return (
    <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 group">
      <div className="flex items-center gap-2 cursor-grab text-gray-400">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
        </svg>
      </div>

      <input
        type="color"
        value={color}
        onChange={e => { setColor(e.target.value); setEditing(true) }}
        className="w-8 h-8 rounded cursor-pointer border-0 p-0"
      />

      {editing ? (
        <div className="flex-1 flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#BA1C21]"
          />
          <input
            type="text"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Description"
            className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#BA1C21]"
          />
          <button onClick={handleSave} className="text-sm text-green-600 hover:text-green-800 font-medium">
            Save
          </button>
          <button onClick={handleCancel} className="text-sm text-gray-500 hover:text-gray-700">
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex-1 flex items-center gap-3">
          <span
            className="font-medium text-sm cursor-pointer hover:underline"
            onClick={() => setEditing(true)}
          >
            {category.name}
          </span>
          {category.description && (
            <span className="text-xs text-gray-500">{category.description}</span>
          )}
        </div>
      )}

      <button
        onClick={() => deleteCategory(category.id)}
        className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity"
        title="Delete category"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  )
}

export default function EffortCategoryEditor() {
  const { categories, loading, addCategory } = useEffortCategories()
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState('#888888')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return

    await addCategory(newName.trim(), newColor)
    setNewName('')
    setNewColor('#888888')
  }

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading categories...</div>
  }

  return (
    <div className="space-y-3">
      {categories.map(cat => (
        <CategoryRow key={cat.id} category={cat} />
      ))}

      <form onSubmit={handleAdd} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-dashed border-gray-300">
        <input
          type="color"
          value={newColor}
          onChange={e => setNewColor(e.target.value)}
          className="w-8 h-8 rounded cursor-pointer border-0 p-0"
        />
        <input
          type="text"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          placeholder="New category name"
          className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#BA1C21]"
        />
        <button
          type="submit"
          disabled={!newName.trim()}
          className="px-3 py-1 text-sm bg-[#00263E] text-white rounded hover:bg-[#003a5c] disabled:opacity-50 transition-colors"
        >
          Add
        </button>
      </form>
    </div>
  )
}
