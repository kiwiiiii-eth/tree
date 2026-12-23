-- 把 wiki 的 Lua data module（return { ... }）轉成 JSON 印到 stdout
-- 用法：lua lua_to_json.lua <file.lua>
local t = dofile(arg[1])

local function esc(s)
  return (s:gsub('[%c"\\]', function(c)
    if c == '"' then return '\\"'
    elseif c == '\\' then return '\\\\'
    elseif c == '\n' then return '\\n'
    else return string.format('\\u%04x', c:byte()) end
  end))
end

local function is_array(v)
  local n = 0
  for k in pairs(v) do
    if type(k) ~= 'number' then return false end
    n = n + 1
  end
  return n > 0 and n == #v
end

local function enc(v)
  local ty = type(v)
  if ty == 'string' then return '"' .. esc(v) .. '"'
  elseif ty == 'number' then
    if v ~= v or v == math.huge or v == -math.huge then return 'null' end
    return tostring(v)
  elseif ty == 'boolean' then return tostring(v)
  elseif ty == 'table' then
    local out = {}
    if is_array(v) then
      for _, x in ipairs(v) do out[#out + 1] = enc(x) end
      return '[' .. table.concat(out, ',') .. ']'
    end
    for k, x in pairs(v) do
      if type(x) ~= 'function' then out[#out + 1] = '"' .. esc(tostring(k)) .. '":' .. enc(x) end
    end
    return '{' .. table.concat(out, ',') .. '}'
  end
  return 'null'
end

print(enc(t))
