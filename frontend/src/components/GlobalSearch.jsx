import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiX } from 'react-icons/fi';
import { searchAPI } from '../services/api';

const GlobalSearch = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await searchAPI.global(query);
        setResults(data.data);
        setIsOpen(true);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const hasResults =
    results &&
    (results.users?.length ||
      results.items?.length ||
      results.sales?.length ||
      results.salesDetails?.length);

  const navigateTo = (path) => {
    navigate(path);
    setQuery('');
    setIsOpen(false);
  };

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users, items, sales..."
          className="input-field pl-10 pr-10 py-2 text-sm"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setResults(null); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <FiX />
          </button>
        )}
      </div>

      {isOpen && query && (
        <div className="absolute top-full mt-2 w-full bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 max-h-96 overflow-y-auto z-50">
          {loading ? (
            <p className="p-4 text-sm text-gray-500 text-center">Searching...</p>
          ) : !hasResults ? (
            <p className="p-4 text-sm text-gray-500 text-center">No results found</p>
          ) : (
            <div className="p-2">
              {results.users?.length > 0 && (
                <div className="mb-2">
                  <p className="px-3 py-1 text-xs font-semibold text-gray-400 uppercase">Users</p>
                  {results.users.map((u) => (
                    <button
                      key={u.user_id}
                      onClick={() => navigateTo('/users')}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg text-sm"
                    >
                      <span className="font-medium">{u.fullname}</span>
                      <span className="text-gray-400 ml-2">@{u.username}</span>
                    </button>
                  ))}
                </div>
              )}
              {results.items?.length > 0 && (
                <div className="mb-2">
                  <p className="px-3 py-1 text-xs font-semibold text-gray-400 uppercase">Items</p>
                  {results.items.map((i) => (
                    <button
                      key={i.item_id}
                      onClick={() => navigateTo('/items')}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg text-sm"
                    >
                      {i.item_name}
                    </button>
                  ))}
                </div>
              )}
              {results.sales?.length > 0 && (
                <div className="mb-2">
                  <p className="px-3 py-1 text-xs font-semibold text-gray-400 uppercase">Sales</p>
                  {results.sales.map((s) => (
                    <button
                      key={s.sale_id}
                      onClick={() => navigateTo('/sales')}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg text-sm"
                    >
                      #{s.sale_id} - {s.customer_name}
                    </button>
                  ))}
                </div>
              )}
              {results.salesDetails?.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-xs font-semibold text-gray-400 uppercase">Sales Details</p>
                  {results.salesDetails.map((sd) => (
                    <button
                      key={sd.sdetail_id}
                      onClick={() => navigateTo('/sales-details')}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg text-sm"
                    >
                      {sd.item_name} - Sale #{sd.sale_id}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GlobalSearch;
