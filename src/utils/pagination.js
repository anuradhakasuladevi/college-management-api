/**
 * Parses pagination query parameters safely.
 * @param {object} query
 * @returns {{ page: number, limit: number, skip: number }}
 */
function getPaginationParams(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 10;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

/**
 * Executes a paginated Mongoose find query and returns items + pagination meta.
 * @param {import('mongoose').Model} model
 * @param {object} filter
 * @param {object} options
 * @returns {Promise<{ items: Array, meta: object }>}
 */
async function paginateQuery(model, filter, options = {}) {
  const {
    query = {},
    populate = '',
    select = '',
    sort = { createdAt: -1 },
  } = options;

  const { page, limit, skip } = getPaginationParams(query);

  let findQuery = model.find(filter).sort(sort).skip(skip).limit(limit);
  if (select) findQuery = findQuery.select(select);
  if (populate) findQuery = findQuery.populate(populate);

  const [items, total] = await Promise.all([
    findQuery.exec(),
    model.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

module.exports = {
  getPaginationParams,
  paginateQuery,
};
