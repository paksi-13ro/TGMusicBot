import { useState } from 'react';
import { FaSearch } from 'react-icons/fa'; 

interface SearchBarProps {
  onSearch: (query: string) => void;
  onInputChange: (query: string) => void;
}

export default function SearchBar({ onSearch, onInputChange }: SearchBarProps) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query);
  };

  const inputHandler = (e: React.ChangeEvent<HTMLInputElement>) => {
    onInputChange(e.target.value);
  }

  return (
    <form onSubmit={handleSubmit} className="flex mb-4 overflow-hidden shadow-md">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onInput={inputHandler}
        placeholder="Поиск треков"
        className="flex-grow px-4 py-2 text-white focus:outline-none bg-gray-800/50 rounded-l-lg rounded-r-none"
      />
      <button
        type="submit"
        className="bg-gray-800/50 px-4 py-2 transition duration-200 hover:bg-gray-700 flex items-center justify-center rounded-r-lg"
      >
        <FaSearch className="text-gray-500" /> 
      </button>
    </form>
  );
}
