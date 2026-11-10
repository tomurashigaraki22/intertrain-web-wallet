// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// A fixed-supply ERC-20. The launchpad mints the whole supply once, at
/// construction; nothing can mint or burn afterwards.
contract LaunchToken {
    string public name;
    string public symbol;
    uint8 public constant decimals = 18;
    uint256 public immutable totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor(string memory n, string memory s, uint256 supply, address holder) {
        name = n;
        symbol = s;
        totalSupply = supply;
        balanceOf[holder] = supply;
        emit Transfer(address(0), holder, supply);
    }

    function transfer(address to, uint256 value) external returns (bool) {
        _move(msg.sender, to, value);
        return true;
    }

    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    function transferFrom(address from, address to, uint256 value) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed != type(uint256).max) {
            require(allowed >= value, "allowance");
            allowance[from][msg.sender] = allowed - value;
        }
        _move(from, to, value);
        return true;
    }

    function _move(address from, address to, uint256 value) private {
        require(to != address(0), "to zero");
        uint256 bal = balanceOf[from];
        require(bal >= value, "balance");
        unchecked { balanceOf[from] = bal - value; }
        balanceOf[to] += value;
        emit Transfer(from, to, value);
    }
}

/// Token launches paired with native WSK, on a constant-product pool.
///
/// - `launch` deploys a fixed-supply token and seeds its pool with the WSK the
///   creator sends plus the token supply (less an optional creator share).
/// - The seed liquidity is locked forever: it is credited to the dead address,
///   so a creator cannot pull the WSK back out ("rug"). Anyone may add more
///   liquidity and remove their own share.
/// - Only tokens created here can be traded here, so every token a pool touches
///   is this file's own, trusted LaunchToken.
/// - 0.3% of each swap stays in the pool for liquidity providers.
///
/// WSK is the chain's native currency at the EVM boundary (18 decimals).
contract WskLaunchpad {
    struct Pool {
        uint256 wsk;     // WSK reserve
        uint256 tok;     // token reserve
        uint256 shares;  // total liquidity shares
    }

    uint256 public constant FEE_BPS = 30;            // 0.30%
    uint256 public constant MIN_LIQUIDITY = 1000;    // shares burned on first mint
    uint256 public constant MAX_CREATOR_BPS = 2000;  // a creator may keep at most 20%
    uint256 public immutable minSeed;                // smallest WSK seed, in wei
    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;

    mapping(address => Pool) public pools;
    mapping(address => mapping(address => uint256)) public sharesOf;
    mapping(address => bool) public isLaunched;
    address[] public launched;

    uint256 private _lock = 1;

    event Launched(address indexed token, address indexed creator, string name, string symbol, uint256 supply, uint256 seedWsk, uint256 creatorTokens);
    event Swapped(address indexed token, address indexed trader, bool buy, uint256 amountIn, uint256 amountOut);
    event LiquidityAdded(address indexed token, address indexed provider, uint256 wsk, uint256 tokens, uint256 shares);
    event LiquidityRemoved(address indexed token, address indexed provider, uint256 wsk, uint256 tokens, uint256 shares);

    modifier nonReentrant() {
        require(_lock == 1, "reentrant");
        _lock = 2;
        _;
        _lock = 1;
    }

    modifier beforeDeadline(uint256 deadline) {
        require(block.timestamp <= deadline, "expired");
        _;
    }

    constructor(uint256 minSeed_) {
        require(minSeed_ > MIN_LIQUIDITY * 2, "min seed");
        minSeed = minSeed_;
    }

    // ---------------------------------------------------------------- launch

    function launch(string calldata name, string calldata symbol, uint256 supply, uint256 creatorBps)
        external
        payable
        nonReentrant
        returns (address token)
    {
        require(msg.value >= minSeed, "seed too small");
        require(creatorBps <= MAX_CREATOR_BPS, "creator share");
        require(bytes(name).length > 0 && bytes(name).length <= 64, "name");
        require(bytes(symbol).length > 0 && bytes(symbol).length <= 12, "symbol");
        require(supply >= 1e6 && supply <= type(uint96).max, "supply");

        uint256 creatorTokens = (supply * creatorBps) / 10_000;
        uint256 poolTokens = supply - creatorTokens;
        // Total supply is held by this contract until it is sent to the pool
        // (kept here) and to the creator.
        token = address(new LaunchToken(name, symbol, supply, address(this)));

        isLaunched[token] = true;
        launched.push(token);

        uint256 shares = _sqrt(msg.value * poolTokens);
        require(shares > MIN_LIQUIDITY, "seed too small");
        pools[token] = Pool({wsk: msg.value, tok: poolTokens, shares: shares});
        sharesOf[token][DEAD] = shares; // locked forever

        if (creatorTokens > 0) require(LaunchToken(token).transfer(msg.sender, creatorTokens), "creator transfer");

        emit Launched(token, msg.sender, name, symbol, supply, msg.value, creatorTokens);
        emit LiquidityAdded(token, DEAD, msg.value, poolTokens, shares);
    }

    // ------------------------------------------------------------------ swap

    /// Buy `token` with the WSK sent along.
    function buy(address token, uint256 minTokensOut, uint256 deadline)
        external
        payable
        nonReentrant
        beforeDeadline(deadline)
        returns (uint256 out)
    {
        Pool storage p = _pool(token);
        require(msg.value > 0, "no WSK");
        out = _amountOut(msg.value, p.wsk, p.tok);
        require(out >= minTokensOut && out > 0, "slippage");
        require(out < p.tok, "drains pool");
        p.wsk += msg.value;
        p.tok -= out;
        require(LaunchToken(token).transfer(msg.sender, out), "transfer");
        emit Swapped(token, msg.sender, true, msg.value, out);
    }

    /// Sell `amountIn` of `token` for WSK. The caller must have approved this contract.
    function sell(address token, uint256 amountIn, uint256 minWskOut, uint256 deadline)
        external
        nonReentrant
        beforeDeadline(deadline)
        returns (uint256 out)
    {
        Pool storage p = _pool(token);
        require(amountIn > 0, "no tokens");
        out = _amountOut(amountIn, p.tok, p.wsk);
        require(out >= minWskOut && out > 0, "slippage");
        require(out < p.wsk, "drains pool");
        require(LaunchToken(token).transferFrom(msg.sender, address(this), amountIn), "transferFrom");
        p.tok += amountIn;
        p.wsk -= out;
        _send(msg.sender, out);
        emit Swapped(token, msg.sender, false, amountIn, out);
    }

    // ------------------------------------------------------------- liquidity

    /// Add liquidity at the current ratio. Send the WSK; the matching token amount
    /// is pulled from the caller (approve first). Unused token allowance is untouched.
    function addLiquidity(address token, uint256 maxTokens, uint256 minShares, uint256 deadline)
        external
        payable
        nonReentrant
        beforeDeadline(deadline)
        returns (uint256 shares, uint256 tokensUsed)
    {
        Pool storage p = _pool(token);
        require(msg.value > 0, "no WSK");
        tokensUsed = (msg.value * p.tok) / p.wsk + 1; // round up in the pool's favour
        require(tokensUsed <= maxTokens, "slippage");
        shares = (msg.value * p.shares) / p.wsk;
        require(shares >= minShares && shares > 0, "slippage");
        require(LaunchToken(token).transferFrom(msg.sender, address(this), tokensUsed), "transferFrom");
        p.wsk += msg.value;
        p.tok += tokensUsed;
        p.shares += shares;
        sharesOf[token][msg.sender] += shares;
        emit LiquidityAdded(token, msg.sender, msg.value, tokensUsed, shares);
    }

    function removeLiquidity(address token, uint256 shares, uint256 minWsk, uint256 minTokens, uint256 deadline)
        external
        nonReentrant
        beforeDeadline(deadline)
        returns (uint256 wskOut, uint256 tokOut)
    {
        Pool storage p = _pool(token);
        require(shares > 0 && sharesOf[token][msg.sender] >= shares, "shares");
        wskOut = (shares * p.wsk) / p.shares;
        tokOut = (shares * p.tok) / p.shares;
        require(wskOut >= minWsk && tokOut >= minTokens, "slippage");
        sharesOf[token][msg.sender] -= shares;
        p.shares -= shares;
        p.wsk -= wskOut;
        p.tok -= tokOut;
        require(LaunchToken(token).transfer(msg.sender, tokOut), "transfer");
        _send(msg.sender, wskOut);
        emit LiquidityRemoved(token, msg.sender, wskOut, tokOut, shares);
    }

    // ----------------------------------------------------------------- views

    function launchedCount() external view returns (uint256) { return launched.length; }

    function quoteBuy(address token, uint256 wskIn) external view returns (uint256) {
        Pool storage p = _pool(token);
        return _amountOut(wskIn, p.wsk, p.tok);
    }

    function quoteSell(address token, uint256 tokensIn) external view returns (uint256) {
        Pool storage p = _pool(token);
        return _amountOut(tokensIn, p.tok, p.wsk);
    }

    // -------------------------------------------------------------- internals

    function _pool(address token) private view returns (Pool storage p) {
        require(isLaunched[token], "unknown token");
        p = pools[token];
    }

    function _amountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) private pure returns (uint256) {
        uint256 inWithFee = amountIn * (10_000 - FEE_BPS);
        return (inWithFee * reserveOut) / (reserveIn * 10_000 + inWithFee);
    }

    function _send(address to, uint256 amount) private {
        (bool ok, ) = to.call{value: amount}("");
        require(ok, "send failed");
    }

    function _sqrt(uint256 x) private pure returns (uint256 y) {
        if (x == 0) return 0;
        uint256 z = (x + 1) / 2;
        y = x;
        while (z < y) { y = z; z = (x / z + z) / 2; }
    }
}
